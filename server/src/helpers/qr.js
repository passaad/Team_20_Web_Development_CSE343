const QRCode = require('qrcode');

async function makeQrDataUrl(text) {
  const dataUrl = await QRCode.toDataURL(text, {
    width: 220,
    margin: 1,
    errorCorrectionLevel: 'M'
  });
  return dataUrl;
}

module.exports = { makeQrDataUrl };
