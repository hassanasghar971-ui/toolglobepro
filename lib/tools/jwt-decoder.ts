export const jwtDecoderTool = {
  slug: "jwt-decoder",
  name: "JWT Decoder, Verifier & Builder",
  h1: "JWT Decoder: Decode, Verify and Build JSON Web Tokens",
  tagline: "Read a JWT, check its expiry, verify the signature and build test tokens without sending anything to a server.",
  metaTitle: "JWT Decoder, Verifier & Builder - Free Online",
  metaDescription:
    "Decode a JSON Web Token, check expiry, verify HS256, RS256 or ES256 signatures and build HS256 tokens. Free, and your token never leaves the browser.",
  category: "developer-tools",
  icon: "key",
  keywords: [
    "jwt decoder",
    "decode jwt online",
    "jwt parser",
    "jwt debugger",
    "json web token decoder",
    "verify jwt signature",
    "check jwt expiry",
    "jwt builder",
    "hs256 jwt generator",
    "jwt claims explained",
  ],
  intro:
    "A JSON Web Token looks like a long string of random letters, but it holds readable data: who the token is for, what it allows and when it expires. Paste a token to see its header, payload and claims in plain language, check whether it has expired, verify its signature, or build a test token of your own. Because a token is a credential, everything runs inside your browser and nothing is uploaded.",
  howTo: [
    "Paste your token into the box. A leading Bearer or Authorization: Bearer is removed for you.",
    "Read the status line to see whether the token is expired, not valid yet, or still active, with a live countdown.",
    "Check the header, payload and the Claims list. Times such as exp and iat are shown in UTC and in your local time.",
    "To verify, enter the shared secret for HS256, HS384 or HS512, or paste the public key (PEM or JWK) for RS, PS and ES algorithms, then press Verify signature.",
    "To create a test token, open Build token, edit the payload, use the exp buttons, add a secret and press Sign token.",
    "Copy any part, download the report, JSON or claims CSV, or press Reset all to clear everything.",
  ],
  sections: [
    {
      heading: "What is inside a JWT",
      paragraphs: [
        "A JWT has three parts separated by dots. The first is the header, which names the signing algorithm. The second is the payload, which carries claims such as the user ID, the issuer and the expiry time. The third is the signature, which lets a server confirm that the first two parts were not changed. The header and payload are only encoded with Base64URL, not encrypted, so anyone holding the token can read them.",
        "This tool splits the token, decodes each part and explains the standard claims. Unknown fields are listed as custom claims, so you can see everything your identity provider or API put into the token.",
      ],
    },
    {
      heading: "Decoding is not the same as verifying",
      paragraphs: [
        "Reading a token tells you what it claims. Only a signature check tells you whether the claim can be trusted. Use Verify signature with the shared secret or the issuer's public key to confirm that the token is genuine and unchanged. A valid signature still does not prove the token is meant for your service, so also check the audience, the issuer and the expiry in your own code.",
        "The tool warns about patterns that often cause security problems: an alg of none, a missing exp claim, a very long lifetime, header fields that point to keys chosen by the token creator, and payload keys named like secrets.",
      ],
    },
    {
      heading: "Debugging login problems faster",
      paragraphs: [
        "Most JWT problems come down to time and keys. A token that is a few minutes expired, a server clock that runs ahead, an nbf in the future, or a secret with an extra space can all produce the same vague unauthorized error. Seeing the exact times and the signature result in one place shortens that search.",
        "The builder helps when you need a token for a local test. Set the claims, choose HS256, HS384 or HS512, sign it with a test secret, and copy it as a ready Authorization header or curl command. For production, sign tokens on your server and never ship the secret to a browser.",
      ],
    },
    {
      heading: "Privacy, limits and supported algorithms",
      paragraphs: [
        "Decoding and verification use the Web Crypto features built into your browser. Your token, secret and keys stay in the open tab and are not saved. Only simple choices, such as the selected mode, are stored on your device. You can still use common sense: for live production tokens, prefer a test token or one that has already expired.",
        "Verification supports HS256, HS384, HS512, RS256, RS384, RS512, PS256, PS384, PS512, ES256, ES384 and ES512 with PEM public keys (SPKI), JWK or JWKS. Encrypted JWE tokens and EdDSA are not supported. Tokens can be up to 200,000 characters.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is it safe to paste my JWT here?",
      a: "The token is decoded in your browser and is not sent to any server. A JWT is still a credential, so avoid pasting live production tokens into any website you do not trust, and prefer a test token or one that has expired.",
    },
    {
      q: "Can anyone read a JWT without the secret?",
      a: "Yes. The header and payload are only Base64URL encoded, not encrypted. The secret or private key is needed to create a valid signature, not to read the contents. Never store passwords or other secrets in a payload.",
    },
    {
      q: "Why does verification say the signature does not match?",
      a: "The most common causes are the wrong secret, an extra space or line break in it, a secret that is actually Base64 encoded, a public key for a different token, or a token that was changed after signing. Try the Base64 option if your provider gives the secret in that form.",
    },
    {
      q: "How is the expiry time calculated?",
      a: "The exp claim is a number of seconds since 1 January 1970 UTC. The tool compares it with your device clock, so a wrong system clock gives a wrong status. The status updates every second while a token with exp is open.",
    },
    {
      q: "Can I verify RS256 and ES256 tokens?",
      a: "Yes. Paste the public key as a PEM block that starts with BEGIN PUBLIC KEY, as a JWK, or as a full JWKS. If a JWKS is pasted, the key with the matching kid is used. Certificates and old PKCS#1 keys must be converted first, and private keys are refused.",
    },
    {
      q: "Does this tool support encrypted JWE tokens?",
      a: "No. A JWE token has five parts and its contents cannot be read without the decryption key. The tool recognises the format and tells you so instead of showing garbage.",
    },
  ],
  features: [
    "Decode header, payload and signature with a coloured token view",
    "Live expired, valid or not-yet-valid status with a countdown",
    "Readable claims with UTC and local times",
    "Verify HS, RS, PS and ES signatures with a secret, PEM, JWK or JWKS",
    "Security warnings for alg none, missing exp and risky payload keys",
    "Build HS256, HS384 and HS512 test tokens with exp shortcuts",
    "Copy as Authorization header or curl command",
    "Copy, download JSON, report .txt and claims CSV",
    "Import or drag and drop a token file",
    "Private: runs in your browser with no upload",
  ],
  schemaType: "WebApplication",
  maxFileMB: 1,
  related: ["base64-converter", "json-formatter", "hash-generator"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default jwtDecoderTool;
