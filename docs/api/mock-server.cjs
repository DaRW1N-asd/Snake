const http = require('node:http');
const collection = require('./TimeManager_API_Collection.json');

const examples = collection.item.flatMap(folder =>
  folder.item.flatMap(item => item.response.map(example => ({
    ...example,
    path: '/' + example.originalRequest.url.path.join('/'),
    query: example.originalRequest.url.query || []
  })))
);

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(body);
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  const name = request.headers['x-mock-response-name'];
  const matches = examples.filter(example =>
    request.method === example.originalRequest.method &&
    url.pathname === example.path &&
    example.query.every(({ key, value }) => url.searchParams.get(key) === value)
  );
  const example = name ? matches.find(item => item.name === name)
    : matches.length === 1 ? matches[0] : undefined;
  if (!example) {
    return sendJson(response, 404, JSON.stringify({
      code: 'MOCK_EXAMPLE_NOT_FOUND',
      error: 'Check the method, URL, query parameters, and x-mock-response-name'
    }));
  }
  sendJson(response, example.code, example.body);
});

module.exports = server;
if (require.main === module) {
  const port = Number(process.env.TIME_MANAGER_MOCK_PORT ?? 3060);
  server.listen(port, '127.0.0.1', () => {
    console.log('Time manager Mock API: http://127.0.0.1:' + server.address().port);
  });
}
