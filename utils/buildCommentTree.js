function buildTree(comments, parentId = null) {
  const tree = [];
  comments
    .filter((c) => String(c.parent) === String(parentId))
    .forEach((c) => {
      const children = buildTree(comments, c._id);
      tree.push({ ...c.toObject(), children });
    });
  return tree;
}

module.exports = buildTree;
