# Security policy

Thank you for helping keep Café Lab Business, the cafés that use it and their staff safe. If you think you have found a security problem, please tell us privately first, so we can fix it before anyone can misuse it.

## How to report

- Email **[SECURITY EMAIL]**, or
- use GitHub’s private vulnerability reporting (“Report a vulnerability” in this repository’s Security tab), if it is turned on.

Please do not report security problems in public issues, pull requests or social media.

**Are you a café using Café Lab Business and do you suspect that a login is being misused?** Remove that staff login in the app straight away, change the manager password, and email **[SECURITY EMAIL]**.

We read reports in English, Dutch and Portuguese.

## What to include

- what the problem is and what an attacker could do with it;
- where it is: the web address, app version (web or iOS) or file in this repository;
- the steps to reproduce it, and a proof of concept if you have one;
- the test accounts and test cafés you used;
- how we can reach you, and whether you would like to be credited.

## What you can expect from us

- We confirm receipt within **5 working days**.
- We give you a first assessment within **10 working days**, and keep you updated at least every 14 days until the problem is solved.
- We fix serious problems as quickly as we can. We aim to fix other problems within 90 days.
- We agree a date for publication with you. Please give us up to 90 days before you disclose details publicly, unless we agree otherwise.
- If a problem affects personal data in a café’s workspace, we inform the café as set out in our processing agreement, so it can meet its own obligations.
- If a vulnerability is being actively exploited, we report it to the authorities where EU law (including the Cyber Resilience Act) requires this, and we inform affected customers.

This is a one-person project. There is **no bug bounty**: we cannot pay for reports. With your permission, we are happy to thank you by name in the release notes.

## Safe harbour

We will not take legal action against you or report you to the police for research that you do in good faith and within these rules:

- Only test with accounts and cafés you created yourself. To test whether one café can reach another café’s data, or whether a staff login can do more than it should, create your own test cafés and staff logins.
- Do not access, change or delete other people’s data beyond the minimum needed to show the problem. If you come across someone else’s personal data or a real café’s data, stop, tell us, and delete any copies.
- Do not disrupt the service: no denial-of-service or load testing, no mass sign-ups and no automated scanning that sends large numbers of requests.
- No social engineering or phishing of cafés, their staff or us, and no physical attacks.
- Do not use the problem for anything other than reporting it to us, and do not share it with others until it is fixed and we have agreed on publication.
- Do not ask for payment in exchange for not disclosing a problem.

This policy follows the approach of the Dutch National Cyber Security Centre’s guideline for coordinated vulnerability disclosure. We can only make this promise for our own systems. The infrastructure of Google (Firebase), Apple and GitHub is covered by their own policies.

## Scope

In scope:

- the Café Lab Business web app at `https://[BUSINESS-DOMAIN]/` and the Café Lab Business iOS app;
- our Firebase configuration, including the Firestore security rules in this repository (shared with Café Lab);
- the code in this repository, including the source in `src/`.

Out of scope:

- vulnerabilities in Google, Apple or GitHub services themselves (please report those to them);
- the Firebase web configuration in `config.js`: it is public by design and does not grant access by itself;
- reports from automated scanners without a demonstrated impact;
- missing HTTP security headers that the current web host does not let us set, unless you can show a concrete attack;
- self-XSS that only affects your own browser, and attacks that need a compromised device.

## Supported versions

The web app updates itself, and we support the latest version of the iOS app. We provide security updates for as long as we offer the service, and intend to do so until at least **[SUPPORT PERIOD END]**.
