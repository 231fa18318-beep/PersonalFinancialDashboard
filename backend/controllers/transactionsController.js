const Transaction = require("../models/Transaction");

exports.getTransactions = async (req, res) => {
  const data = await Transaction.find().sort({ createdAt: -1 });
  res.json(data);
};

exports.addTransaction = async (req, res) => {
  const transaction = await Transaction.create(req.body);
  res.status(201).json(transaction);
};
