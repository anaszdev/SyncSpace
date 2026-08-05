const mongoose = require('mongoose');
const profileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  bio: {
    type: String,
  },
  location: {
    type: String,
  },
  website: {
    type: String,
  },
});
const Profile = mongoose.model('Profile', profileSchema);
module.exports = Profile;
