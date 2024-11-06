// controllers/paymentController.js
const { prismaWrite, prismaRead } = require("../config/db");

exports.getAllPayments = async (req, res) => {
  try {
    const payments = await prismaRead.payment.findMany();
    res.json(payments);
  } catch (error) {
    res.status(500).json({ error: "Failed to retrieve payments" });
  }
};

exports.addPayment = async (req, res) => {
  const { parentName, studentName, amount, status, dueDate } = req.body;

  try {
    const newPayment = await prismaWrite.payment.create({
      data: {
        parentName,
        studentName,
        amount,
        status,
        dueDate,
      },
    });
    res.status(201).json({ message: "Payment added successfully", payment: newPayment });
  } catch (error) {
    res.status(500).json({ error: "Failed to add payment" });
  }
};

exports.filterPaymentsByStatus = async (req, res) => {
  const { status } = req.params;

  try {
    const payments = await prismaRead.payment.findMany({
      where: { status },
    });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ error: "Failed to filter payments" });
  }
};
