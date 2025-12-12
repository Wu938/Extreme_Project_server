const mongoose = require('mongoose');

const ContactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  contactMethods: [
    {
      type: {
        type: String,
        enum: ['phone', 'email', 'social', 'address'],
        required: true
      },
      value: {
        type: String,
        required: true
      },
      label: {
        type: String,
        default: ''
      }
    }
  ],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Contact', ContactSchema);
