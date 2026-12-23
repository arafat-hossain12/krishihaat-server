// Lets async route handlers throw; Express 5 forwards the error, this keeps older habits safe too.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
