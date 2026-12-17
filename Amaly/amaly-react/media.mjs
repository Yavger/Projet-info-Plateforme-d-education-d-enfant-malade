export function sendMedia(req, res, send, { mime, length }, getBytes) {
  const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
  let start = 0, end = length - 1;
  if (range && (range[1] || range[2])) {
    if (!range[1]) start = Math.max(0, length - Number(range[2]));
    else {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    }
    if (start > end) {
      res.setHeader('Content-Range', 'bytes */' + length);
      return send(416, { error: 'Plage indisponible.' });
    }
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${start}-${end}/${length}`);
  }
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', mime);
  res.setHeader('Content-Length', end - start + 1);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method === 'HEAD') return res.end();
  res.end(getBytes(start + 1, end - start + 1));
}
