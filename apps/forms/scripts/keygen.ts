import { generateKeys } from "../src/seal.js";

// Run on the computer of the person who will hold the private key, never on the web server.
const keys = generateKeys();
console.log("Public key (set as FORMS_REGISTRATION_PUBLIC_KEY on the server):\n");
console.log(keys.publicKey);
console.log(
  "\nPrivate key (store in the password manager; needed to read registrations; never put it on the server):\n",
);
console.log(keys.privateKey);
