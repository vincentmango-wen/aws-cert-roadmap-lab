function handler(event) {
  var r = event.request;
  var host = r.headers.host && r.headers.host.value.toLowerCase();
  var m = /^\/\.well-known\/first-publication\/v1\/([a-z0-9]+(?:-[a-z0-9]+)*)\.json$/.exec(r.uri);
  if (!m || m[1].length > 120) {
    return { statusCode: 404, statusDescription: 'Not Found' };
  }
  if (host === 'aws-cert-roadmap-lab.com') {
    return { statusCode: 301, statusDescription: 'Moved Permanently',
      headers: { location: { value: 'https://www.aws-cert-roadmap-lab.com' + r.uri } } };
  }
  if (host !== 'www.aws-cert-roadmap-lab.com') {
    return { statusCode: 404, statusDescription: 'Not Found' };
  }
  r.uri = '/v1/' + m[1] + '.json';
  return r;
}