const http = require('http');
const fs = require('fs');
const path = require('path');

const port = 8000;

// MIME types
const mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  let pathname = req.url;
  if (pathname === '/') {
    pathname = '/index.html';
  }

  // Default to index.html for root path
  if (pathname === '/') {
    pathname = '/index.html';
  }

  const filePath = path.join(__dirname, pathname);
  const ext = path.extname(filePath).toLowerCase();
  const mimeType = mimeTypes[ext] || 'application/octet-stream';

  // Security: prevent directory traversal
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('403 Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        // File not found
        res.writeHead(404, { 'Content-Type': 'text/html' });
        res.end(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>404 - Not Found</title>
            <style>
              body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
              h1 { color: #333; }
              p { color: #666; }
            </style>
          </head>
          <body>
            <h1>404 - File Not Found</h1>
            <p>The requested file <code>${pathname}</code> could not be found.</p>
            <p><a href="/">← Back to Chatbot Tester</a></p>
          </body>
          </html>
        `);
      } else {
        // Server error
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error');
      }
    } else {
      // Success
      res.writeHead(200, {
        'Content-Type': mimeType,
        'Cache-Control': 'no-cache' // Disable cache for development
      });
      res.end(data);
    }
  });
});

server.listen(port, () => {
  console.log(`🚀 Chatbot Tester server running at:`);
  console.log(`   Local:   http://localhost:${port}`);
  console.log(`   Network: http://[your-ip]:${port}`);
  console.log('');
  console.log('📝 To stop the server, press Ctrl+C');
  console.log('🔧 Make sure to configure your API keys in the web interface');
  console.log('');
  console.log(`🔗 Click to open: http://localhost:${port}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down server...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});