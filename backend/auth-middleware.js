import jwt from "jsonwebtoken";
import jwksClient from "jwks-rsa";

const COGNITO_REGION = process.env.COGNITO_REGION ?? "us-east-1";
const COGNITO_POOL_ID = process.env.COGNITO_POOL_ID ?? "";

const JWKS_URI = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_POOL_ID}/.well-known/jwks.json`;
const ISSUER = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/${COGNITO_POOL_ID}`;

const client = jwksClient({ jwksUri: JWKS_URI, cache: true, rateLimit: true });

function getKey(header, callback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) {
      callback(err, null);
      return;
    }
    const signingKey = key.getPublicKey();
    callback(null, signingKey);
  });
}

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or invalid Authorization header" });
  }

  const token = authHeader.split(" ")[1];

  jwt.verify(token, getKey, { issuer: ISSUER, algorithms: ["RS256"] }, (err, decoded) => {
    if (err) {
      console.error("[auth] JWT verify error:", err.message);
      return res.status(401).json({ error: "Invalid or expired token" });
    }

    req.user = {
      sub: decoded.sub,
      email: decoded.email,
      name: decoded.name || "",
    };

    next();
  });
}
