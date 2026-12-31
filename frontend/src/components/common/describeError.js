// Turns a failed API request into a message for the user. Errors we throw ourselves already
// carry one. The browser's own errors ("Failed to fetch", "Unexpected token '<'") don't.
export default function describeError(error, fallback) {
  if (error instanceof TypeError) return "Unable to connect to the server.";
  if (error instanceof SyntaxError) return "The server sent an unexpected reply. Please try again.";
  return error.message || fallback;
}
