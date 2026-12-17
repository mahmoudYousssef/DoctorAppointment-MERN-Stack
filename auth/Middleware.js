import jwt from 'jsonwebtoken';

const auth = (requireRole = null) => (req, res, next) => {
  const authorization = /^Bearer (\S+)$/i.exec(req.get('authorization') || '');
  if (!authorization) return res.status(401).json({ message: 'Sign in to continue.' });
  try {
    req.user = jwt.verify(authorization[1], process.env.SECRET_KEY, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Sign in again.' });
  }
  if (requireRole && req.user.role !== requireRole) {
    return res.status(403).json({ message: 'You do not have permission to do that.' });
  }
  return next();
};
export default auth;
