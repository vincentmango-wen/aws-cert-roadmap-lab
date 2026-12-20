#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
export AWS_PAGER="" AWS_CLI_AUTO_PROMPT=off AWS_MAX_ATTEMPTS=1
trap 'printf "STOP: step failed (line %s). Do not retry any write; use status to read back.\n" "$LINENO" >&2' ERR
die(){ printf 'STOP: %s\n' "$*" >&2; exit 1; }
confirm(){ local x; read -r -p "Type $1 to proceed: " x; [[ "$x" == "$1" ]] || die "confirmation did not match"; }
a(){
  local errors rc
  errors="$(mktemp "${TMPDIR:-/tmp}/cf400-aws-errors.XXXXXX")"
  if aws --region us-east-1 --no-cli-pager "$@" 2>"$errors"; then
    rm -f -- "$errors"
  else
    rc=$?
    printf 'AWS command failed; only inspect this private diagnostic file yourself: %s\n' "$errors" >&2
    return "$rc"
  fi
}
cf(){ a cloudfront --output json "$@"; }
hash(){ sha256sum "$1" | awk '{print $1}'; }
jqcanon(){ jq -cS . "$1"; }
s_hash(){ jqcanon "$1" | sha256sum | awk '{print $1}'; }
url_function=aws-cert-url-rewrite
receipt=aws437-first-publication-rewrite
www=www.aws-cert-roadmap-lab.com
apex=aws-cert-roadmap-lab.com
prefix='/.well-known/first-publication/v1/*'

normalize_result(){
  jq -ce '
    .TestResult |
    select((.FunctionErrorMessage // "")=="" and ((.ComputeUtilization|tonumber)<80)) |
    .FunctionOutput|fromjson |
    (.response // .request // .) |
    {status:((.statusCode // 0)|tonumber),uri:(.uri // ""),location:(.headers.location.value // ""),cache:(.headers["cache-control"].value // ""),body:(.body // null)}
  ' "$1"
}
# Sort name groups by the untouched raw name; sort ties by the original index.
# Never URI-decode or rewrite exact pairs, and never sort values within one name.
same_head_location(){
  jq -en --arg expected "$1" --arg actual "$2" '
    def pairs:
      split("&") | to_entries |
      map(. as $r | ($r.value | index("=")) as $eq |
        if ($eq == null or $eq == 0) then error("invalid raw query pair")
        else [($r.value[0:$eq]),$r.key,$r.value] end) |
      sort_by(.[0], .[1]) | map(.[2]);
    def signature:
      index("?") as $q |
      if $q == null or contains("#") then error("expected unfragmented Location with query")
      else [.[0:$q],(.[($q+1):] | pairs)] end;
    ($expected | signature) == ($actual | signature)
  ' >/dev/null
}
assert_desired(){
  local expectation="$1" actual="$2" event="$3" name="$4" expected_location actual_location
  if [[ "$fn" == "$url_function" && "$name" == 17 ]]; then
    jq -e --arg h "$www" '
      .request.method=="HEAD" and .request.uri=="/zh/terms/s3/" and .request.headers.host.value==$h
    ' "$event" >/dev/null || return 1
    jq -e '.type=="redirect" and .value=="/zh/terms/s3?ref=search%20console&path=%2F&plus=a+b&flag=&tag=seo&tag=stage"
      and .cache=="public, max-age=300"' "$expectation" >/dev/null || return 1
    jq -e '.status==301 and .cache=="public, max-age=300" and .body==null' "$actual" >/dev/null || return 1
    expected_location="$(jq -er '.value | select(type=="string")' "$expectation")" || return 1
    actual_location="$(jq -er '.location | select(type=="string")' "$actual")" || return 1
    same_head_location "$expected_location" "$actual_location" || die "HEAD fixture query/path differs after raw-name grouping"
  else
    jq -e --slurpfile actual "$actual" '
      $actual[0] as $a |
      if .type=="redirect" then $a.status==301 and $a.location==.value and $a.cache==.cache and $a.body==null
      elif .type=="not-found" then $a.status==404 and $a.location=="" and $a.cache=="" and $a.body==null
      else $a.status==0 and $a.uri==.value end
    ' "$expectation" >/dev/null
  fi
}
check_recorded_head(){
  local root="$1" temporary
  [[ -f "$root/candidate-test/17.raw" && -f "$root/candidate-test/17.normal" ]] || die "original HEAD evidence missing"
  temporary="$(mktemp "${TMPDIR:-/tmp}/cf400-head.XXXXXX")"
  if normalize_result "$root/candidate-test/17.raw" > "$temporary" &&
     cmp -s "$temporary" "$root/candidate-test/17.normal" &&
     assert_desired "$root/events/17.expect" "$temporary" "$root/events/17.event" 17; then
    rm -f -- "$temporary"
    printf 'Recorded HEAD fixture 17 matches: only order between different raw query names may vary.
'
  else
    rm -f -- "$temporary"
    die "recorded HEAD evidence is not equivalent"
  fi
}
action="${1:-}"
if [[ "$action" == offline-head-check ]]; then
  command -v jq >/dev/null || die "missing jq"
  [[ $# == 2 && -d "$2/events" ]] || die "provide original private preflight directory"
  [[ "$(cut -d' ' -f1 "$2/pins")" == "$url_function" ]] || die "HEAD replay applies only to URL rewrite"
  fn=$url_function
  check_recorded_head "$2"
  exit
fi
for p in aws jq sha256sum awk cmp curl; do command -v "$p" >/dev/null || die "missing $p"; done
[[ "$action" =~ ^(preflight|prepare|recheck-prepared|publish|status|rollback-prepare|rollback-publish|probe)$ ]] || die "unknown action"
if [[ "$action" == preflight ]]; then
  [[ $# == 4 && "$3" =~ ^[0-9a-f]{40}$ && "$4" =~ ^[0-9a-f]{64}$ ]] || die "preflight requires Function name, reviewed master commit and source SHA-256"
  fn=$2; sha=$3; expected=$4
  read -r -s -p 'Expected production account number from the AWS Console (private): ' acct; printf '\n'
  [[ "$acct" =~ ^[0-9]{12}$ ]] || die "expected a 12-digit account number"
else
  [[ $# -ge 2 && ( $# == 2 || ( "$action" == probe && $# == 3 ) ) && -f "$2/account.txt" && -d "$2/before" ]] || die "provide original private preflight directory"
  w="$(cd "$2" && pwd -P)"
  read -r acct < "$w/account.txt"
  read -r fn sha expected < "$w/pins"
  [[ "$sha" =~ ^[0-9a-f]{40}$ && "$expected" =~ ^[0-9a-f]{64}$ ]] || die "invalid saved pins"
fi
case "$fn" in
  "$url_function") source_file=url-rewrite.js;;
  "$receipt") source_file=first-publication-rewrite.js;;
  *) die "unsupported Function name";;
esac
identity=$(a sts get-caller-identity --query Account --output text)
[[ "$identity" == "$acct" ]] || die "credential account does not match production"
snapshot() {
  local d="$1" stage id
  mkdir -m 700 "$d"
  cf list-distributions > "$d/distributions.json"
  jq -er --arg h "$www" --arg a "$apex" '
    [.DistributionList.Items[]? | select((.Aliases.Items // []) | (index($h) or index($a)))] |
    if length == 1 and (.[0].Aliases.Items | (index($h) and index($a))) then .[0].Id else error("production alias mismatch") end
  ' "$d/distributions.json" > "$d/id"
  read -r id < "$d/id"
  cf get-distribution-config --id "$id" > "$d/config.json"
  cf get-distribution --id "$id" > "$d/status.json"
  # Validate both functions are used only by the two reviewed behaviors, nowhere else.
  jq -e --arg i "$id" --arg f "$url_function" --arg r "$receipt" --arg p "$prefix" '
    [ .DistributionList.Items[]? as $d |
      ([$d.DefaultCacheBehavior|. + {PathPattern:"default"}] + ($d.CacheBehaviors.Items // []))[] as $b |
      ($b.FunctionAssociations.Items // [])[] |
      select((.FunctionARN|split("/")|last) as $n | $n==$f or $n==$r) |
      [$d.Id,$b.PathPattern,.EventType,(.FunctionARN|split("/")|last)] ] |
    sort == ([[$i,"default","viewer-request",$f],[$i,$p,"viewer-request",$r]]|sort)
  ' "$d/distributions.json" >/dev/null
  jq -e --arg p "$prefix" --arg f "$url_function" --arg r "$receipt" '
    .DistributionConfig as $c |
    ([$c.DefaultCacheBehavior, ($c.CacheBehaviors.Items // [])[] | (.FunctionAssociations.Items // [])[]] | length==2) and
    (($c.DefaultCacheBehavior.FunctionAssociations.Items // []) |
      length==1 and .[0].EventType=="viewer-request" and (.[0].FunctionARN|endswith("/"+$f))) and
    ([($c.CacheBehaviors.Items // [])[] | select(.PathPattern==$p) |
      .FunctionAssociations.Items[]? | select(.EventType=="viewer-request" and (.FunctionARN|endswith("/"+$r)))]|length==1) and
    ([$c.CustomErrorResponses.Items[]? | select(.ErrorCode==403 or .ErrorCode==404) |
      [.ErrorCode,(.ResponseCode|tostring),.ResponsePagePath]]|sort)==[[403,"404","/404.html"],[404,"404","/404.html"]]
  ' "$d/config.json" >/dev/null
  for stage in LIVE DEVELOPMENT; do
    cf describe-function --name "$fn" --stage "$stage" > "$d/$stage.describe.json"
    cf get-function --name "$fn" --stage "$stage" "$d/$stage.js" > "$d/$stage.get.json"
    [[ -s "$d/$stage.js" ]] || die "source read returned no bytes"
    jq -e --slurpfile x "$d/$stage.describe.json" '.ETag == $x[0].ETag' "$d/$stage.get.json" >/dev/null
    jq -e '.FunctionSummary.FunctionConfig.Runtime=="cloudfront-js-2.0" and ((.FunctionSummary.FunctionConfig.KeyValueStoreAssociations.Quantity // 0)==0)' "$d/$stage.describe.json" >/dev/null
    jq -S '.FunctionSummary.FunctionConfig' "$d/$stage.describe.json" > "$d/$stage.function-config.json"
  done
}
etag(){ jq -er .ETag "$1/$2.describe.json"; }
status(){ jq -er '.FunctionSummary.Status' "$1/LIVE.describe.json"; }
ready(){ [[ "$(status "$1")" == DEPLOYED ]] && jq -e '.Distribution.Status=="Deployed"' "$1/status.json" >/dev/null; }
same_distribution(){
  cmp -s "$1/id" "$2/id" &&
  [[ "$(s_hash "$1/config.json")" == "$(s_hash "$2/config.json")" ]] ||
    die "distribution configuration or its ETag drifted";
}
require_forward_receipt(){
  local d="$1"
  [[ -f "$w/publish-verified.json" ]] || die "verified forward publication receipt missing"
  cmp -s "$w/before/id" "$d/id" || die "distribution identity drift"
  jq -ceS '.DistributionConfig | objects' "$w/before/config.json" > "$d/rollback-original.canonical.json"
  jq -ceS '.DistributionConfig | objects' "$d/config.json" > "$d/rollback-current.canonical.json"
  cmp -s "$d/rollback-original.canonical.json" "$d/rollback-current.canonical.json" || die "distribution config changed"
  jq -ceS . "$d/config.json" > "$d/rollback-whole.canonical.json"
  cmp -s "$w/publish-verified.json" "$d/rollback-whole.canonical.json" || die "distribution ETag changed since verified forward release"
}
same_stage(){
  local x="$1" y="$2" st="$3"
  [[ "$(etag "$x" "$st")" == "$(etag "$y" "$st")" &&
     "$(hash "$x/$st.js")" == "$(hash "$y/$st.js")" &&
     "$(s_hash "$x/$st.function-config.json")" == "$(s_hash "$y/$st.function-config.json")" ]] ||
      die "unexpected $st stage drift";
}
report(){
  printf '\nLIVE and DEVELOPMENT (hashes only):\n'
  for stage in LIVE DEVELOPMENT; do
    printf '%s ' "$stage"; hash "$1/$stage.js";
    jq -r '.FunctionSummary | [.FunctionMetadata.LastModifiedTime, .Status, .FunctionConfig.Runtime] | @tsv' "$1/$stage.describe.json"
  done
  printf 'Distribution status: '; jq -r '.Distribution.Status' "$1/status.json"
}
fixtures(){
  local f="$1" path dest method n=0
  mkdir -m 700 "$f"
  emit(){
    local h="$1" uri="$2" m="$3" qs="$4" expectation="$5" loc="$6" cache="${7:-}"
    n=$((n+1))
    jq -n --arg h "$h" --arg u "$uri" --arg m "$m" --arg fn "$fn" --argjson q "$qs" --arg id "$(cat "$w/before/id")" --arg domain "$(jq -r .Distribution.DomainName "$w/before/status.json")" \
      '{version:"1.0",context:{distributionDomainName:$domain,distributionId:$id,eventType:"viewer-request",functionName:$fn,requestId:"cf400-fixture"},viewer:{ip:"203.0.113.10"},request:{method:$m,uri:$u,querystring:$q,headers:{host:{value:$h}},cookies:{}}}' > "$f/$n.event"
    jq -n --arg t "$expectation" --arg x "$loc" --arg c "$cache" '{type:$t,value:$x,cache:$c}' > "$f/$n.expect"
  }
  if [[ "$fn" == "$receipt" ]]; then
    local rpath="/.well-known/first-publication/v1" long_id
    printf -v long_id '%0121d' 0
    emit "$www" "$rpath/issue-496-amplify.json" GET '{}' uri /v1/issue-496-amplify.json
    emit "$www" "$rpath/saa-c03-079-108.json" HEAD '{}' uri /v1/saa-c03-079-108.json
    emit "$apex" "$rpath/issue-496-amplify.json" GET '{}' redirect "https://$www$rpath/issue-496-amplify.json"
    emit "$www" "$rpath/bad--slug.json" GET '{}' not-found ''
    emit "$www" "$rpath/$long_id.json" GET '{}' not-found ''
    emit invalid.example "$rpath/issue-496-amplify.json" GET '{}' not-found ''
    return
  fi
  local q='{"ref":{"value":"search%20console"},"path":{"value":"%2F"},"plus":{"value":"a+b"},"flag":{"value":""},"tag":{"value":"seo","multiValue":[{"value":"seo"},{"value":"stage"}]}}'
  local qs='ref=search%20console&path=%2F&plus=a+b&flag=&tag=seo&tag=stage'
  emit "$apex" /terms/s3/ GET '{"ref":{"value":"source"}}' redirect "https://$www/terms/s3/?ref=source"
  emit "$www" / GET '{}' uri /index.html
  for path in /terms/s3 /en/terms/s3 /zh/terms/s3 /en /zh /terms-of-service /en/terms/cf400-synthetic-missing-20261220; do
    emit "$www" "$path/" GET '{}' redirect "$path" 'public, max-age=300'
    emit "$www" "$path" GET '{}' uri "$path.html"
  done
  emit "$www" /zh/terms/s3/ HEAD "$q" redirect "/zh/terms/s3?$qs" 'public, max-age=300'
  emit "$www" /sitemap.xml GET '{}' uri /sitemap.xml
  emit "$www" /_next/static/ GET '{}' uri /_next/static/index.html
  emit "$www" /terms/s3/ POST '{}' uri /terms/s3/index.html
  emit "$www" /api/contact/ GET '{}' uri /api/contact/index.html
}
run_tests(){
  local st="$1" tag="$2" into="$3" compare="$4" e base name
  mkdir -m 700 "$into"
  for e in "$w"/events/*.event; do
    base="${e%.event}"; name="${base##*/}"
    cf test-function --name "$fn" --stage "$st" --if-match "$tag" --event-object "fileb://$e" > "$into/$name.raw"
    normalize_result "$into/$name.raw" > "$into/$name.normal"
    if [[ "$compare" == desired ]]; then
      assert_desired "$base.expect" "$into/$name.normal" "$e" "$name"
    elif [[ "$compare" == rollback ]]; then
      cmp -s "$into/$name.normal" "$w/baseline-test/$name.normal" || die "rollback fixture $name differs"
    fi
  done
  printf 'All fixtures passed (%s).\n' "$into"
}
probe(){
  local pf="${1:-new}" p receipt_id st loc headers head_url
  [[ "$pf" == new || "$pf" == old ]] || die "probe mode must be new or old"
  if [[ "$fn" == "$receipt" ]]; then
    local path="/.well-known/first-publication/v1"
    for receipt_id in issue-496-amplify saa-c03-079-108; do
      curl -fsS --max-time 20 "https://$www$path/$receipt_id.json" | jq -cSe 'objects' > "$w/probe-$receipt_id.json"
      if [[ -f "$w/before/$receipt_id.json" ]]; then
        cmp -s "$w/probe-$receipt_id.json" "$w/before/$receipt_id.json" || die "receipt body changed"
      fi
    done
    loc=$(curl -sS --path-as-is --max-time 20 -o /dev/null -w '%{http_code} %{redirect_url}' "https://$apex$path/issue-496-amplify.json")
    [[ "$loc" == "301 https://$www$path/issue-496-amplify.json" ]] || die "receipt apex probe differs"
    st=$(curl -sS --path-as-is --max-time 20 -o /dev/null -w '%{http_code}' "https://$www$path/bad--slug.json")
    [[ "$st" == 404 ]] || die "malformed receipt must return 404"
    printf 'All four receipt HTTP probes passed.\n'
    return
  fi
  for p in / /sitemap.xml /terms/s3 /en/terms/s3 /zh/terms/s3; do
    st=$(curl --silent --show-error --max-time 20 -o /dev/null -w '%{http_code}' "https://$www$p")
    [[ "$st" == 200 ]] || die "expected 200 on $p, got $st"
  done
  loc=$(curl --silent --show-error --path-as-is --max-time 20 -o /dev/null -w '%{http_code} %{redirect_url}' "https://$apex/terms/s3/?ref=source")
  [[ "$loc" == "301 https://$www/terms/s3/?ref=source" ]] || die "apex probe differs"
  local stem
  for p in /terms/s3 /en/terms/s3 /zh/terms/s3; do
    stem="${p#/}"; stem="${stem//\//-}"
    loc=$(curl --silent --show-error --path-as-is --max-time 20 -o /dev/null -w '%{http_code} %{redirect_url}' "https://$www$p/")
    if [[ "$pf" == new ]]; then
      [[ "$loc" == "301 https://$www$p" ]] || die "trailing slash probe differs for $p"
    elif [[ -f "$w/before/$stem.slash" ]]; then
      [[ "$loc" == "$(cat "$w/before/$stem.slash")" ]] || die "rollback trailing slash result differs from baseline for $p"
    else
      [[ "$action" == preflight ]] || die "missing old slash baseline"
      [[ "$loc" != "301 https://$www$p" ]] || die "site already shows candidate redirect for $p; review"
      printf '%s
' "$loc" > "$w/before/$stem.slash"
    fi
  done
  if [[ "$pf" == new ]]; then
    headers="$(mktemp "$w/head-response.XXXXXX")"
    head_url="https://$www/zh/terms/s3/?ref=search%20console&path=%2F&plus=a+b&flag=&tag=seo&tag=stage"
    st=$(curl --head --silent --show-error --path-as-is --max-time 20 --dump-header "$headers" -o /dev/null -w '%{http_code}' "$head_url")
    [[ "$st" == 301 ]] || die "HEAD query probe is not 301"
    loc="$(LC_ALL=C awk '
      tolower($0) ~ /^location:/ {
        sub(/^[^:]*:[ \t]*/, ""); sub(/\r$/, ""); value=$0; count++
      }
      END { if (count!=1 || value=="") exit 1; print value }
    ' "$headers")"
    same_head_location '/zh/terms/s3?ref=search%20console&path=%2F&plus=a+b&flag=&tag=seo&tag=stage' "$loc" || die "HEAD query probe differs"
  fi
  st=$(curl --silent --show-error --path-as-is --location --max-redirs 2 --max-time 20 -o /dev/null -w '%{http_code}' "https://$www/en/terms/cf400-synthetic-missing-20261220/")
  [[ "$st" == 404 ]] || die "unknown page final status is $st (expected 404)"
  for receipt_id in issue-496-amplify saa-c03-079-108; do
    curl -fsS --max-time 20 "https://$www/.well-known/first-publication/v1/$receipt_id.json" | jq -cS . > "$w/probe-$receipt_id.json"
    if [[ -f "$w/before/$receipt_id.json" ]]; then cmp -s "$w/probe-$receipt_id.json" "$w/before/$receipt_id.json" || die "receipt body changed"; fi
  done
  printf 'All public read-only probes passed in this environment.\n'
}
case "$action" in
  preflight)
    command -v git >/dev/null || die "missing git"
    w=$(mktemp -d "$HOME/cf400-backup.XXXXXX")
    printf '%s\n' "$acct" > "$w/account.txt"
    printf '%s %s %s\n' "$fn" "$sha" "$expected" > "$w/pins"
    git -C "$w" init -q source
    git -C "$w/source" remote add origin https://github.com/vincentmango-wen/aws-cert-roadmap-lab.git
    git -C "$w/source" fetch --quiet --depth=1 origin "$sha"
    [[ "$(git -C "$w/source" rev-parse FETCH_HEAD)" == "$sha" ]] || die "unexpected source"
    git -C "$w/source" show "$sha:infra/cloudfront/$source_file" > "$w/candidate.js"
    [[ "$(hash "$w/candidate.js")" == "$expected" ]] || die "candidate checksum mismatch"
    snapshot "$w/before"
    ready "$w/before" || die "distribution or LIVE not stable"
    cmp -s "$w/before/LIVE.js" "$w/before/DEVELOPMENT.js" || die "LIVE and DEVELOPMENT differ; no overwrite"
    cmp -s "$w/before/LIVE.function-config.json" "$w/before/DEVELOPMENT.function-config.json" || die "LIVE and DEVELOPMENT configs differ"
    if [[ "$(hash "$w/before/LIVE.js")" == "$expected" ]]; then die "candidate is already LIVE; no write"; fi
    fixtures "$w/events"
    probe old
    for rid in issue-496-amplify saa-c03-079-108; do cp "$w/probe-$rid.json" "$w/before/$rid.json"; done
    report "$w/before"
    printf '\nPrivate backup %s. Read and verify it before requesting write authorization.\n' "$w"
    ;;
  prepare)
    [[ ! -e "$w/prepare-attempt" ]] || die "prepare already attempted; use status"
    confirm APPROVED-UPDATE-400-DEVELOPMENT
    d=$(mktemp -d "$w/read.XXXXXX"); rmdir "$d"; snapshot "$d"
    ready "$d" || die "not stable"
    same_distribution "$w/before" "$d"; same_stage "$w/before" "$d" LIVE; same_stage "$w/before" "$d" DEVELOPMENT
    [[ "$(hash "$w/candidate.js")" == "$expected" ]] || die "candidate checksum mismatch"
    (set -o noclobber; printf 'attempted\n' > "$w/prepare-attempt") || die "prepare already attempted"
    run_tests LIVE "$(etag "$d" LIVE)" "$w/baseline-test" baseline
    cf update-function --name "$fn" --if-match "$(etag "$d" DEVELOPMENT)" --function-code "fileb://$w/candidate.js" --function-config "file://$w/before/LIVE.function-config.json" > "$w/update.json"
    snapshot "$w/prepared"
    same_distribution "$w/before" "$w/prepared"; same_stage "$w/before" "$w/prepared" LIVE
    [[ "$(hash "$w/prepared/DEVELOPMENT.js")" == "$expected" ]] || die "wrong DEVELOPMENT bytes"
    cmp -s "$w/prepared/DEVELOPMENT.function-config.json" "$w/before/LIVE.function-config.json" || die "unexpected DEVELOPMENT config"
    run_tests DEVELOPMENT "$(etag "$w/prepared" DEVELOPMENT)" "$w/candidate-test" desired
    touch "$w/passed"
    printf 'Candidate remains DEVELOPMENT only. Inspect results and obtain separate publish approval.\n'
    ;;
  recheck-prepared)
    [[ "$fn" == "$url_function" ]] || die "recorded HEAD recheck applies only to URL rewrite"
    for f in prepare-attempt update.json prepared/LIVE.js prepared/DEVELOPMENT.js candidate.js; do
      [[ -f "$w/$f" ]] || die "missing saved preparation evidence"
    done
    for f in passed publish-attempt rollback-attempt rollback-publish-attempt recheck-prepared-attempt candidate-recheck; do
      [[ ! -e "$w/$f" ]] || die "previous recheck or publication exists; stop"
    done
    shopt -s nullglob
    original_events=("$w"/events/*.event)
    original_expect=("$w"/events/*.expect)
    baseline_normal=("$w"/baseline-test/*.normal)
    baseline_raw=("$w"/baseline-test/*.raw)
    [[ ${#original_events[@]} == 21 && ${#original_expect[@]} == 21 &&
       ${#baseline_normal[@]} == 21 && ${#baseline_raw[@]} == 21 ]] || die "need the original 21 fixtures and baseline results"
    for n in {1..21}; do
      [[ -s "$w/events/$n.event" && -s "$w/events/$n.expect" &&
         -s "$w/baseline-test/$n.normal" && -s "$w/baseline-test/$n.raw" ]] || die "original fixture or baseline is missing"
      [[ "$(normalize_result "$w/baseline-test/$n.raw")" == "$(cat "$w/baseline-test/$n.normal")" ]] || die "original LIVE baseline does not verify"
    done
    check_recorded_head "$w"
    [[ "$(hash "$w/candidate.js")" == "$expected" && "$(hash "$w/prepared/DEVELOPMENT.js")" == "$expected" ]] || die "saved candidate hash mismatch"
    cmp -s "$w/prepared/DEVELOPMENT.function-config.json" "$w/before/LIVE.function-config.json" || die "saved candidate config mismatch"
    same_distribution "$w/before" "$w/prepared"; same_stage "$w/before" "$w/prepared" LIVE
    confirm APPROVED-RECHECK-400-DEVELOPMENT
    d=$(mktemp -d "$w/recheck-read.XXXXXX"); rmdir "$d"; snapshot "$d"
    ready "$d" || die "not stable"
    same_distribution "$w/prepared" "$d"; same_stage "$w/prepared" "$d" LIVE; same_stage "$w/prepared" "$d" DEVELOPMENT
    (set -o noclobber; printf 'TestFunction only
' > "$w/recheck-prepared-attempt") || die "recheck already attempted"
    run_tests DEVELOPMENT "$(etag "$w/prepared" DEVELOPMENT)" "$w/candidate-recheck" desired
    recheck_raw=("$w"/candidate-recheck/*.raw)
    recheck_normal=("$w"/candidate-recheck/*.normal)
    [[ ${#recheck_raw[@]} == 21 && ${#recheck_normal[@]} == 21 ]] || die "need 21 passing recheck results"
    d=$(mktemp -d "$w/recheck-read.XXXXXX"); rmdir "$d"; snapshot "$d"
    ready "$d" || die "not stable after testing"
    same_distribution "$w/prepared" "$d"; same_stage "$w/prepared" "$d" LIVE; same_stage "$w/prepared" "$d" DEVELOPMENT
    [[ ! -e "$w/publish-attempt" && ! -e "$w/rollback-publish-attempt" ]] || die "publication state changed during recheck"
    (set -o noclobber; printf '21 exact DEVELOPMENT fixtures passed after test-only recheck
' > "$w/passed")
    printf '21/21 DEVELOPMENT fixtures passed. No UpdateFunction or PublishFunction; wait for separate LIVE approval.
'
    ;;
  publish|rollback-publish)
    if [[ "$action" == publish ]]; then
      [[ -f "$w/passed" && ! -e "$w/publish-attempt" ]] || die "already attempted or tests not passed"
      [[ "$(hash "$w/prepared/DEVELOPMENT.js")" == "$expected" ]] || die "prepared source is not the reviewed pin"
      b="$w/prepared"; c=APPROVED-PUBLISH-400; marker="$w/publish-attempt"
    else
      [[ -f "$w/rollback-passed" && ! -e "$w/rollback-publish-attempt" ]] || die "rollback already attempted or untested"
      b="$w/rollback-prepared"; c=APPROVED-PUBLISH-400-ROLLBACK; marker="$w/rollback-publish-attempt"
    fi
    confirm "$c"
    d=$(mktemp -d "$w/read.XXXXXX"); rmdir "$d"; snapshot "$d"
    ready "$d" || die "not stable"
    same_distribution "$b" "$d"; same_stage "$b" "$d" LIVE; same_stage "$b" "$d" DEVELOPMENT
    (set -o noclobber; printf 'attempted\n' > "$marker") || die "publish already attempted"
    cf publish-function --name "$fn" --if-match "$(etag "$b" DEVELOPMENT)" > "$marker.json"
    printf 'Publish API returned. No rerun. Use status to verify propagation.\n'
    ;;
  status)
    d=$(mktemp -d "$w/read.XXXXXX"); rmdir "$d"; snapshot "$d"
    if [[ -f "$w/publish-attempt" && ! -e "$w/rollback-attempt" && ! -e "$w/rollback-publish-attempt" ]]; then
      read -r id < "$d/id"
      cmp -s "$w/before/id" "$d/id" || die "distribution identity drift"
      cf get-distribution-config --id "$id" > "$d/config-final.json"
      jq -ceS . "$d/config.json" > "$d/first.canonical.json"
      jq -ceS . "$d/config-final.json" > "$d/final.canonical.json"
      cmp -s "$d/first.canonical.json" "$d/final.canonical.json" || die "distribution read changed"
      jq -e --slurpfile view "$d/status.json" --slurpfile before "$w/before/status.json" '
        .ETag == $view[0].ETag and .DistributionConfig == $view[0].Distribution.DistributionConfig and
        $view[0].Distribution.LastModifiedTime == $before[0].Distribution.LastModifiedTime
      ' "$d/config.json" >/dev/null || die "distribution views disagree"
      jq -ceS '.DistributionConfig | objects' "$w/before/config.json" > "$d/original.canonical.json"
      jq -ceS '.DistributionConfig | objects' "$d/config.json" > "$d/current.canonical.json"
      cmp -s "$d/original.canonical.json" "$d/current.canonical.json" || die "canonical distribution configuration changed"
      [[ "$(hash "$d/DEVELOPMENT.js")" == "$expected" ]] || die "DEVELOPMENT source drift"
      cmp -s "$w/prepared/DEVELOPMENT.function-config.json" "$d/DEVELOPMENT.function-config.json" || die "DEVELOPMENT config drift"
    elif [[ -e "$w/rollback-attempt" ]]; then
      require_forward_receipt "$d"
    else
      same_distribution "$w/before" "$d"
    fi
    report "$d"
    cmp -s "$w/before/LIVE.function-config.json" "$d/LIVE.function-config.json" || die "LIVE config drift"
    if [[ -f "$w/rollback-publish-attempt" ]]; then
      target="$(hash "$w/before/LIVE.js")"; phase=rollback
    elif [[ -f "$w/publish-attempt" ]]; then
      target="$expected"; phase=publish
    else
      target="$(hash "$w/before/LIVE.js")"; phase=prepublish
    fi
    [[ "$(hash "$d/LIVE.js")" == "$target" ]] || die "LIVE SHA-256 mismatch for $phase; do not probe or rerun publish"
    printf 'Verified LIVE SHA-256 for %s: %s\n' "$phase" "$target"
    ready "$d" || die "propagation is not confirmed; wait and run status again, never repeat publish"
    if [[ "$phase" == publish && ! -e "$w/rollback-attempt" ]]; then
      if [[ ! -e "$w/publish-verified.json" ]]; then
        ln "$d/first.canonical.json" "$w/publish-verified.json" || die "concurrent verification; read back"
      fi
      require_forward_receipt "$d"
    fi
    printf 'Function and distribution deployed; LIVE config still matches backup.\n'
    ;;
  rollback-prepare)
    [[ -f "$w/publish-attempt" && ! -e "$w/rollback-attempt" && -d "$w/baseline-test" ]] || die "rollback not eligible"
    confirm APPROVED-UPDATE-400-ROLLBACK
    d=$(mktemp -d "$w/read.XXXXXX"); rmdir "$d"; snapshot "$d"
    ready "$d" || die "not stable"; require_forward_receipt "$d"
    [[ "$(hash "$d/LIVE.js")" == "$expected" ]] || die "candidate not LIVE or unrelated drift"
    cmp -s "$w/prepared/DEVELOPMENT.js" "$d/DEVELOPMENT.js" || die "DEVELOPMENT source drifted after publish"
    cmp -s "$w/prepared/DEVELOPMENT.function-config.json" "$d/DEVELOPMENT.function-config.json" || die "DEVELOPMENT config drifted after publish"
    cmp -s "$w/before/LIVE.function-config.json" "$d/LIVE.function-config.json" || die "LIVE config drift"
    (set -o noclobber; printf 'attempted\n' > "$w/rollback-attempt") || die "rollback already attempted"
    cf update-function --name "$fn" --if-match "$(etag "$d" DEVELOPMENT)" --function-code "fileb://$w/before/LIVE.js" --function-config "file://$w/before/LIVE.function-config.json" > "$w/rollback-update.json"
    snapshot "$w/rollback-prepared"
    same_distribution "$d" "$w/rollback-prepared"; same_stage "$d" "$w/rollback-prepared" LIVE
    cmp -s "$w/before/LIVE.js" "$w/rollback-prepared/DEVELOPMENT.js" || die "rollback bytes diverged"
    cmp -s "$w/before/LIVE.function-config.json" "$w/rollback-prepared/DEVELOPMENT.function-config.json" || die "rollback config diverged"
    run_tests DEVELOPMENT "$(etag "$w/rollback-prepared" DEVELOPMENT)" "$w/rollback-test" rollback
    touch "$w/rollback-passed"
    printf 'Rollback version tested in DEVELOPMENT. Obtain approval for rollback publish.\n'
    ;;
  probe)
    case "${3:-new}" in
      new) [[ -f "$w/publish-attempt" && ! -e "$w/rollback-attempt" ]] || die "forward publish evidence required";;
      old) [[ -f "$w/rollback-publish-attempt" ]] || die "rollback publish evidence required";;
      *) die "probe mode must be new or old";;
    esac
    bash "$0" status "$w"
    probe "${3:-new}"
    ;;
esac
