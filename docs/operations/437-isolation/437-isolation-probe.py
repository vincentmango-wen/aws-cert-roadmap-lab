#!/usr/bin/env python3
"""GitHub isolation runner. No production credentials or resource names."""
import base64, datetime, json, os, pathlib, re, subprocess, sys, tempfile, urllib.parse, urllib.request
REPO='__AWS437_ISOLATED_REPO__'
BR='refs/heads/test/437-isolation-20270101'
NEG='refs/heads/test/437-isolation-negative-20270101'
ENV='aws437-isolation-20270101'
WRONG_ENV='aws437-isolation-wrong-20270101'
CALLER=REPO+'/.github/workflows/437-isolation-caller.yml'
REUSABLE=REPO+'/.github/workflows/437-isolation-reusable.yml'
BAD_REUSABLE=REPO+'/.github/workflows/437-isolation-wrong-reusable.yml'
ALIASES=('437-isolation-renamed.yml','437-ISOLATION-caller.yml','437-isolation-same-display.yml')
REPO_ID=os.environ.get('AWS437_REPO_ID',''); OWNER_ID=os.environ.get('AWS437_OWNER_ID','')
AUD='sts.amazonaws.com'; BAD_AUD='aws437-invalid-audience'
REGION='ap-northeast-1'
KEY_STATE='controller/v1/checkpoint.json'; KEY_RECEIPT='v1/g3-test.json'
RECEIPT=b'{"synthetic":true,"receipt":"g3-test"}\n'
INITIAL=b'{"synthetic":true,"checkpoint":0}\n'; LATEST=b'{"synthetic":true,"checkpoint":1}\n'
BUDGET={'wrong_branch':120,'wrong_env':90,'wrong_reusable':90,'direct':90,'wrong_aud':90,'mirror':90,'positive':45}
class Stop(Exception): pass
def need(cond,reason):
    if not cond: raise Stop(reason)
def utcnow(): return datetime.datetime.now(datetime.timezone.utc)
def window(exp,minutes,now=None):
    try:
        deadline=datetime.datetime.fromisoformat(exp.replace('Z','+00:00'))
        remaining=(deadline-(now or utcnow())).total_seconds()
    except (ValueError,TypeError): raise Stop('invalid expiry') from None
    need(remaining>=minutes*60,'insufficient trust window')
    return int(remaining)
def repo_parts():
    need(REPO.casefold() != 'vincentmango-wen/aws-cert-roadmap-lab' and re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+',REPO) is not None,
         'isolated repository not configured or formal repository prohibited')
    return REPO.split('/',1)
def validate_context(c,case):
    repo_parts()
    need(c['repository']==REPO and c['event']=='push','repository/event guard')
    branch=NEG if case=='wrong_branch' else BR
    need(c['ref']==branch,'branch guard')
    need(c['environment']==(WRONG_ENV if case=='wrong_env' else ENV),'environment guard')
    wf=c['workflow_ref']
    if case=='caller_guard':
        need(wf in {REPO+'/.github/workflows/'+x+'@'+BR for x in ALIASES},'caller guard variant mismatch')
        need(wf!=CALLER+'@'+BR,'allowed caller is not a negative variant')
    else: need(wf==CALLER+'@'+branch,'caller-path guard')
def expected_claims(c,case):
    owner,repo_name=repo_parts()
    env=c['environment']; branch=c['ref']; wf=c['workflow_ref']
    job=(BAD_REUSABLE if case=='wrong_reusable' else REUSABLE)+'@'+branch
    return {'aud':BAD_AUD if case=='wrong_aud' else AUD,
            'sub':f'repo:{owner}@{OWNER_ID}/{repo_name}@{REPO_ID}:environment:{env}',
            'repository':REPO,'repository_id':REPO_ID,'repository_owner_id':OWNER_ID,'ref':branch,
            'environment':env,'workflow_ref':wf,'event_name':'push','run_id':c['run_id'],
            'job_workflow_ref':wf if case=='direct' else job}
def validate_claims(claims,c,case,now_epoch=None):
    expect=expected_claims(c,case)
    for k,v in expect.items():
        if case=='direct' and k=='job_workflow_ref':
            need(claims.get(k) in (None,expect['workflow_ref']),'direct job unexpectedly reusable')
        else: need(claims.get(k)==v,'actual claim mismatch: '+k)
    now=utcnow().timestamp() if now_epoch is None else now_epoch
    need(claims.get('iss')=='https://token.actions.githubusercontent.com','issuer mismatch')
    need(type(claims.get('exp')) is int and type(claims.get('nbf')) is int and claims['nbf']<=now+30 and claims['exp']>now+30,'token timing invalid')
def token_for(c,case):
    aud=BAD_AUD if case=='wrong_aud' else AUD
    base=os.environ['ACTIONS_ID_TOKEN_REQUEST_URL']
    u=urllib.parse.urlsplit(base)
    need(u.scheme=='https' and not u.username and not u.password and u.hostname and (u.hostname.endswith('.actions.githubusercontent.com') or u.hostname=='token.actions.githubusercontent.com'),'unexpected GitHub token host')
    q=[(k,v) for k,v in urllib.parse.parse_qsl(u.query) if k!='audience']
    url=urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,urllib.parse.urlencode(q+[('audience',aud)]),''))
    req=urllib.request.Request(url,headers={'Authorization':'Bearer '+os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN'],'Accept':'application/json'})
    # Do not follow redirects with authorization.
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args,**kwargs): return None
    with urllib.request.build_opener(NoRedirect()).open(req,timeout=15) as response:
        token=json.loads(response.read(1024*1024))['value']
    parts=token.split('.'); need(len(parts)==3,'JWT malformed')
    claims=json.loads(base64.urlsafe_b64decode(parts[1]+'='*(-len(parts[1])%4)))
    validate_claims(claims,c,case)
    return token
def clean_env(creds=None):
    out={k:v for k,v in os.environ.items() if not k.startswith(('AWS_','ACTIONS_ID_TOKEN_'))}
    out.update(AWS_DEFAULT_REGION=REGION,AWS_REGION=REGION,AWS_PAGER='',AWS_MAX_ATTEMPTS='1',
               AWS_CLI_AUTO_PROMPT='off',AWS_EC2_METADATA_DISABLED='true',
               AWS_IGNORE_CONFIGURED_ENDPOINT_URLS='true',AWS_CONFIG_FILE='/dev/null',AWS_SHARED_CREDENTIALS_FILE='/dev/null')
    if creds: out.update(AWS_ACCESS_KEY_ID=creds['AccessKeyId'],AWS_SECRET_ACCESS_KEY=creds['SecretAccessKey'],AWS_SESSION_TOKEN=creds['SessionToken'])
    return out
def aws(args,creds=None):
    p=subprocess.run(['aws','--region',REGION,'--no-cli-pager','--output','json',*args],env=clean_env(creds),capture_output=True,text=True,timeout=45)
    if p.returncode:
        found=re.search(r'An error occurred \(([^)]+)\) when calling the \w+ operation',p.stderr)
        code=found.group(1) if found else 'UnexpectedCLIError'
        return None,code,p.stderr
    return json.loads(p.stdout) if p.stdout.strip() else {},None,''
def assert_sts_denial(case,code,detail):
    ok=(code=='AccessDenied') or (case=='wrong_aud' and code=='InvalidIdentityToken' and 'incorrect token audience' in detail.lower())
    need(ok,'negative STS did not return specified denial')
def check_error(expect,actual):
    need(expect==actual,'unexpected AWS result (no retry)')
def assume(c,case,role,account,nonce,deadline):
    window(deadline,BUDGET[case])
    arn=f'arn:aws:iam::{account}:role/aws437-iso-{nonce}-{role}'
    token=token_for(c,case)
    with tempfile.TemporaryDirectory(prefix='aws437-jwt-') as d:
        f=pathlib.Path(d)/'token'; f.write_text(token); f.chmod(0o600)
        value,code,detail=aws(['sts','assume-role-with-web-identity','--role-arn',arn,'--role-session-name','aws437-isolation','--web-identity-token','file://'+str(f),'--duration-seconds','900'])
    if case!='positive':
        need(value is None,'unexpected credentials from negative STS; STOP and lock')
        assert_sts_denial(case,code,detail)
        print('G3_STS_DENIAL PASS case='+case+' role='+role,flush=True); return None
    check_error(None,code)
    creds=value['Credentials']
    assumed=f'arn:aws:sts::{account}:assumed-role/aws437-iso-{nonce}-{role}/aws437-isolation'
    need(value['AssumedRoleUser']['Arn']==assumed,'wrong assumed role')
    expiry=datetime.datetime.fromisoformat(creds['Expiration'].replace('Z','+00:00'))
    rem=(expiry-utcnow()).total_seconds()
    need(120<=rem<=915,'session duration not 900 seconds')
    identity,e,_=aws(['sts','get-caller-identity'],creds); check_error(None,e)
    need(identity['Arn']==assumed and identity['Account']==account,'wrong caller identity')
    print('G3_STS_POSITIVE PASS role='+role,flush=True); return creds
# name, role, bucket, operation, expected AWS error, key, body, condition
# No writes outside the ephemeral isolated buckets. Even negative probes use synthetic bytes.
def s3_matrix():
    return [
      ('receipt_first','receipt','receipt','put',None,KEY_RECEIPT,RECEIPT,'none_star'),
      ('receipt_duplicate','receipt','receipt','put','PreconditionFailed',KEY_RECEIPT,RECEIPT,'none_star'),
      ('receipt_no_header','receipt','receipt','put','AccessDenied','v1/no-header.json',RECEIPT,None),
      ('receipt_wrong_prefix','receipt','receipt','put','AccessDenied','outside/test.json',RECEIPT,'none_star'),
      ('receipt_list','receipt','receipt','list','AccessDenied',None,None,None),
      ('receipt_read','receipt','receipt','get','AccessDenied',KEY_RECEIPT,None,None),
      ('receipt_delete','receipt','receipt','delete','AccessDenied',KEY_RECEIPT,None,None),
      ('receipt_delete_version','receipt','receipt','delete_version','AccessDenied',KEY_RECEIPT,None,None),
      ('receipt_writes_state','receipt','state','put','AccessDenied',KEY_STATE,INITIAL,'none_star'),
      ('state_initial','state','state','put',None,KEY_STATE,INITIAL,'none_star'),
      ('state_duplicate','state','state','put','PreconditionFailed',KEY_STATE,INITIAL,'none_star'),
      ('state_read_initial','state','state','get',None,KEY_STATE,INITIAL,None),
      ('state_cas','state','state','put',None,KEY_STATE,LATEST,'match_initial'),
      ('state_stale','state','state','put','PreconditionFailed',KEY_STATE,INITIAL,'match_initial'),
      ('state_no_header','state','state','put','AccessDenied',KEY_STATE,INITIAL,None),
      ('state_wildcard','state','state','put','AccessDenied',KEY_STATE,INITIAL,'match_star'),
      ('state_wrong_prefix','state','state','put','AccessDenied','controller/v1/unapproved.json',INITIAL,'none_star'),
      ('state_read_latest','state','state','get',None,KEY_STATE,LATEST,None),
      ('state_list','state','state','list','AccessDenied',None,None,None),
      ('state_delete','state','state','delete','AccessDenied',KEY_STATE,None,None),
      ('state_delete_version','state','state','delete_version','AccessDenied',KEY_STATE,None,None),
      ('receipt_reads_state','receipt','state','get','AccessDenied',KEY_STATE,None,None),
      ('state_writes_receipt','state','receipt','put','AccessDenied','v1/wrong-role.json',RECEIPT,'none_star'),
      ('state_reads_receipt','state','receipt','get','AccessDenied',KEY_RECEIPT,None,None)]
def s3_run(account,nonce,deadline,credentials):
    initial_etag=None; versions={}
    with tempfile.TemporaryDirectory(prefix='aws437-synthetic-') as t:
        path=pathlib.Path(t)/'payload'
        for name,role,bucket,op,expect,key,body,condition in s3_matrix():
            window(deadline,5)
            creds=credentials[role]; window(creds['Expiration'],2)
            args=['s3api',{'put':'put-object','get':'get-object','list':'list-objects-v2','delete':'delete-object','delete_version':'delete-object'}[op],
                  '--bucket',f'aws437-iso-{nonce}-{bucket}','--expected-bucket-owner',account]
            if key: args+=['--key',key]
            if op=='delete_version':
                need(bucket in versions,'missing version ID'); args+=['--version-id',versions[bucket]]
            if path.exists(): path.unlink()
            if op=='put':
                path.write_bytes(body); args+=['--body',str(path)]
                if condition=='none_star': args+=['--if-none-match','*']
                elif condition=='match_initial':
                    need(initial_etag and initial_etag!='*','missing first ETag'); args+=['--if-match',initial_etag]
                elif condition=='match_star': args+=['--if-match','*']
            elif op=='get': args+=[str(path)]
            value,err,_=aws(args,creds); check_error(expect,err)
            if expect is None:
                if op=='get': need(path.read_bytes()==body,'body mismatch')
                if name=='state_read_initial':
                    initial_etag=value.get('ETag'); need(isinstance(initial_etag,str) and len(initial_etag)>2,'invalid ETag')
                if op=='put':
                    need(value.get('VersionId') not in (None,'','null'),'not versioned')
                    versions[bucket]=value['VersionId']
            print('G3_S3 PASS case='+name,flush=True)
    print('G3_S3_MATRIX PASS checks='+str(len(s3_matrix())),flush=True)
def main():
    os.umask(0o077)
    case=os.environ['AWS437_CASE']
    need(case in (*BUDGET,'caller_guard'),'unknown case')
    c={'repository':os.environ['GITHUB_REPOSITORY'],'ref':os.environ['GITHUB_REF'],'workflow_ref':os.environ['GITHUB_WORKFLOW_REF'],
       'event':os.environ['GITHUB_EVENT_NAME'],'environment':os.environ['AWS437_TEST_ENV'],'run_id':os.environ['GITHUB_RUN_ID']}
    validate_context(c,case)
    if case=='caller_guard':
        print('G3_CALLER_GUARD PASS before_token=true'); return
    account=os.environ.get('AWS437_ISO_ACCOUNT',''); nonce=os.environ.get('AWS437_NONCE',''); deadline=os.environ.get('AWS437_EXPIRY','')
    need(re.fullmatch(r'\d{12}',account) and re.fullmatch(r'[0-9a-f]{20}',nonce) and re.fullmatch(r'[0-9]+',OWNER_ID) and re.fullmatch(r'[0-9]+',REPO_ID),'private configuration missing')
    window(deadline,BUDGET[case])
    if case=='mirror':
        assume(c,case,'mirror',account,nonce,deadline)
        print('G3_MIRROR_DENY PASS permissions=none actual_cross_repo=SKIP'); return
    if case!='positive':
        for role in ('receipt','state'): assume(c,case,role,account,nonce,deadline)
        print('G3_NEGATIVE_CASE PASS case='+case+' roles=2'); return
    credentials={role:assume(c,case,role,account,nonce,deadline) for role in ('receipt','state')}
    s3_run(account,nonce,deadline,credentials)
if __name__=='__main__':
    try: main()
    except Stop as e:
        print('G3_RUN STOP '+str(e),flush=True); sys.exit(1)
    except BaseException:
        # Never print raw exception, token, credentials or service error.
        print('G3_RUN STOP unexpected failure (cancel and lock; no rerun)',flush=True); sys.exit(1)
