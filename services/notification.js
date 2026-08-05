const Notification = require('./../models/notificationModel.js');

exports.sendNotification = async (options = {}) => {
  const { sender, receiver, type, ...rest } = options;

  // Validate required fields
  if (!sender || !receiver || !type) {
    throw new Error('sender, receiver, and type are required');
  }

  // Build message
  let message = '';
  switch (type) {
    case 'likePost':
      message = `${sender.username} liked your post`;
      break;
    case 'likeComment':
      message = `${sender.username} liked your comment`;
      break;
    case 'comment':
      message = `${sender.username} commented on your post`;
      break;
    case 'reply':
      message = `${sender.username} replied to you`;
      break;
    case 'mention':
      message = `${sender.username} mentioned you`;
      break;
    case 'follow':
      message = `${sender.username} followed you`;
      break;
    default:
      message = `${sender.username} did something`;
  }

  // Create notification
  const notif = await Notification.create({
    sender,
    receiver,
    type,
    message,
    ...rest, // post, comment, root, relatedId, etc.
  });

  // Emit realtime notification
  if (global._io) {
    global._io.to(receiver.toString()).emit('notification', {
      ...notif.toObject(),
      senderName: sender.username,
    });
  }

  return notif;
};

exports.deleteNotification = async (relatedId) => {
  await Notification.findOneAndDelete({ relatedId });
};
