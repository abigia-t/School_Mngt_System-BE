// models/paymentModel.js
const db = require('../config/dbConfig');

const Payment = {
  getAllPayments: (callback) => {
    const query = 'SELECT * FROM payments';
    db.query(query, callback);
  },

  addPayment: (newPayment, callback) => {
    const query = 'INSERT INTO payments SET ?';
    db.query(query, newPayment, callback);
  },

  filterPaymentsByStatus: (status, callback) => {
    const query = 'SELECT * FROM payments WHERE status = ?';
    db.query(query, [status], callback);
  },
};

module.exports = Payment;
