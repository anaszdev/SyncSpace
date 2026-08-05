await Notification.findOneAndDelete({
  sender: user.id,
  receiver: comment.user._id,
  type: 'likeComment',
  targetId: comment._id,
});

// emit live delete (optional)
if (global._io) {
  global._io.to(comment.user._id.toString()).emit('notificationDeleted', {
    sender: user.id,
    type: 'likeComment',
    targetId: comment._id,
  });
}
// dsfsdfsfsfsf/ //
