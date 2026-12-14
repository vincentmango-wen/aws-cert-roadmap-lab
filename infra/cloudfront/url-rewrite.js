function serializeQueryString(querystring) {
    var pairs = [];

    if (!querystring) {
        return '';
    }

    for (var key in querystring) {
        if (!Object.prototype.hasOwnProperty.call(querystring, key)) {
            continue;
        }

        var entry = querystring[key];
        var entries = entry && entry.multiValue ? entry.multiValue : [entry];

        for (var index = 0; index < entries.length; index += 1) {
            var value = entries[index] && entries[index].value;
            if (typeof value === 'undefined') {
                value = '';
            }
            pairs.push(key + '=' + value);
        }
    }

    return pairs.length ? '?' + pairs.join('&') : '';
}

// The current static export has flat HTML for these routes, not directory indexes.
function isFlatPagePath(uri) {
    return /^\/(?:en|zh)$/.test(uri)
        || uri === '/terms-of-service'
        || /^(?:\/(?:en|zh))?\/(?:about|architectures|blog|certifications|comparisons|contact|disclaimer|privacy|questions|roadmap|terms|updates)$/.test(uri)
        || /^(?:\/(?:en|zh))?\/(?:architectures|blog|comparisons|questions|terms)\/[a-z0-9][a-z0-9_-]*$/.test(uri);
}

function handler(event) {
    var request = event.request;
    var uri = request.uri;
    var host = request.headers.host && request.headers.host.value;

    if (host && host.toLowerCase() === 'aws-cert-roadmap-lab.com') {
        return {
            statusCode: 301,
            statusDescription: 'Moved Permanently',
            headers: {
                location: {
                    value: 'https://www.aws-cert-roadmap-lab.com' + uri + serializeQueryString(request.querystring)
                }
            }
        };
    }

    if (host && host.toLowerCase() === 'www.aws-cert-roadmap-lab.com'
        && (request.method === 'GET' || request.method === 'HEAD') && uri.endsWith('/')) {
        var canonicalUri = uri.slice(0, -1);
        if (isFlatPagePath(canonicalUri)) {
            return {
                statusCode: 301,
                statusDescription: 'Moved Permanently',
                headers: {
                    location: { value: canonicalUri + serializeQueryString(request.querystring) },
                    'cache-control': { value: 'public, max-age=300' }
                }
            };
        }
    }

    if (uri.endsWith('/')) {
        request.uri = uri + 'index.html';
    } else if (uri.lastIndexOf('.') <= uri.lastIndexOf('/')) {
        request.uri = uri + '.html';
    }

    return request;
}
