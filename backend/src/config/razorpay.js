const Razorpay = require('razorpay');

// Instantiated lazily so the whole server doesn't crash on boot when
// Razorpay keys haven't been configured yet — only routes that actually use
// payments fail, with a clear error, until real keys are added to .env.
let instance = null;

const getRazorpay = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    const error = new Error('Razorpay is not configured — set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env');
    error.statusCode = 503;
    throw error;
  }
  instance ??= new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
  return instance;
};

module.exports = getRazorpay;
