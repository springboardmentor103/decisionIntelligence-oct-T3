/**
 * Remove soft-deleted comments from a comment tree.
 * Replies of a deleted comment are promoted so active discussion stays visible.
 */
export const removeDeletedComments = (nodes) =>
  (Array.isArray(nodes) ? nodes : []).flatMap((node) => {
    const replies = removeDeletedComments(node.replies);
    if (node.deleted) return replies;
    return [{ ...node, replies }];
  });
