// Local OIDC identity provider for development and e2e tests only.
// Accepts every request and signs in a fixed user without a login screen.
// https://github.com/axa-group/oauth2-mock-server
import process from "node:process";
import { OAuth2Server, Events } from "oauth2-mock-server";

export const mockUser = {
  sub: "mock-user",
  name: "Mock User",
  preferred_username: "mock",
  email: "mock@example.com",
};
/** Stands in for the Zitadel project ID, which Zitadel adds to access token audiences */
export const mockApiAudience = "mock-project";

export async function startMockIdp(port = 8911, host = "localhost") {
  const server = new OAuth2Server();
  await server.issuer.keys.generate("RS256");

  server.service.on(Events.BeforeTokenSigning, (token, req) => {
    const clientId = req.body?.client_id;
    const isIdToken = token.payload.aud === clientId;
    Object.assign(token.payload, { sub: mockUser.sub });
    if (isIdToken) {
      Object.assign(token.payload, mockUser, { azp: clientId });
    } else {
      Object.assign(token.payload, { aud: [mockApiAudience, clientId], client_id: clientId });
    }
  });
  server.service.on(Events.BeforeUserinfo, (userInfoResponse) => {
    userInfoResponse.body = { ...mockUser };
  });

  await server.start(port, host);
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.MOCK_IDP_PORT ?? 8911);
  const server = await startMockIdp(port);
  console.log(`Mock IdP running at ${server.issuer.url}`);
}
