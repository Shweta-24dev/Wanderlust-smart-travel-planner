// Parses and replaces req.body. Unknown fields are stripped, so clients can never
// send owner, trip, totals or status fields we did not allow.
export const validate = (schema) => (req, _res, next) => {
  req.body = schema.parse(req.body ?? {});
  next();
};
