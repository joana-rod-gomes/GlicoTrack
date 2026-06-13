import mongoose = require('mongoose');

const passwordResetTokenSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true, 
    index: true 
  },
  tokenHash: { 
    type: String, 
    required: true, 
    unique: true 
  },
  usedAt: { 
    type: Date 
  }
}, { timestamps: true });

const PasswordResetToken = mongoose.model('PasswordResetToken', passwordResetTokenSchema);

module.exports = PasswordResetToken;
