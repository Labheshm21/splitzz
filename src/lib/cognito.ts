import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserAttribute,
  type CognitoUserSession,
} from "amazon-cognito-identity-js";

const POOL_DATA = {
  UserPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID ?? "",
  ClientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID ?? "",
};

export const userPool = new CognitoUserPool(POOL_DATA);

export interface CognitoAuthResult {
  idToken: string;
  email: string;
  sub: string;
  name: string;
}

function generateUsername(email: string): string {
  const prefix = email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "");
  return `${prefix}_${Date.now()}`;
}

export function cognitoSignUp(
  email: string,
  password: string,
  name: string
): Promise<{ userSub: string; username: string }> {
  const username = generateUsername(email);
  console.log("[cognito] signup start", { email, name, username });

  return new Promise((resolve, reject) => {
    const attributes = [
      new CognitoUserAttribute({ Name: "email", Value: email }),
      new CognitoUserAttribute({ Name: "name", Value: name }),
    ];

    userPool.signUp(username, password, attributes, [], (err, result) => {
      if (err) {
        console.error("[cognito] signup error", err.message);
        reject(err);
        return;
      }
      const userSub = result?.userSub ?? "";
      console.log("[cognito] signup success", { userSub, username });
      resolve({ userSub, username });
    });
  });
}

export function cognitoLogin(
  email: string,
  password: string
): Promise<CognitoAuthResult> {
  console.log("[cognito] login start", { email });

  return new Promise((resolve, reject) => {
    const user = new CognitoUser({ Username: email, Pool: userPool });
    const authDetails = new AuthenticationDetails({ Username: email, Password: password });

    user.authenticateUser(authDetails, {
      onSuccess: (session: CognitoUserSession) => {
        const idToken = session.getIdToken().getJwtToken();
        const payload = session.getIdToken().payload;

        console.log("[cognito] login token", idToken.slice(0, 40) + "...");
        console.log("[cognito] decoded payload", payload);

        localStorage.setItem("token", idToken);

        resolve({
          idToken,
          email: payload.email as string,
          sub: payload.sub as string,
          name: (payload.name as string) || "",
        });
      },
      onFailure: (err) => {
        console.error("[cognito] login error", err.message);
        reject(err);
      },
    });
  });
}

export function cognitoLogout(): void {
  const user = userPool.getCurrentUser();
  if (user) {
    user.signOut();
  }
  localStorage.removeItem("token");
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export function getCurrentSession(): Promise<CognitoUserSession | null> {
  return new Promise((resolve) => {
    const user = userPool.getCurrentUser();
    if (!user) {
      resolve(null);
      return;
    }
    user.getSession((err: Error | null, session: CognitoUserSession | null) => {
      if (err || !session || !session.isValid()) {
        resolve(null);
        return;
      }
      resolve(session);
    });
  });
}
