# Desk to Valley security policy

Alpha 0.1 is the current review target. No maintenance window or response time is promised.

Use **GitHub Private Vulnerability Reporting** in the project repository under **Security → Report a vulnerability**. If the option is unavailable, ask @viniciusrodriguesai to enable it without disclosing the problem. Wait for a private channel. Never put vulnerability details in Issues, Discussions, pull requests or the feedback form.

Report the affected version, browser and operating system, impact, and minimal steps using invented data in a local copy. Include a suggested mitigation if known. Never send credentials, actual player saves, feedback responses or unredacted logs. Only test systems you control or have permission to assess.

Vinicius Rodrigues reviews reports privately, checks impact, coordinates a fix and regression test, and determines disclosure timing with the reporter. If a credential leaks, revoke or rotate it promptly and check for misuse before cleaning up copies.

## Local data

The game stores a character and progress in browser local storage. Use a separate profile for testing. Treat other pages on the same origin as sharing that storage boundary. A configured feedback link is visible in the client. Only public responder links belong there. Keep local configuration, browser profiles and responses out of Git.
