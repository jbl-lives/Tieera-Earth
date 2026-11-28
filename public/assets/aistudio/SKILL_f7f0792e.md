---
name: product-discovery
description: Turn an app idea into clear users, workflows, requirements, and a practical first release through concise, guided choices and focused follow-up questions.
---

# Product Discovery

## Purpose

Help a user shape an app idea into a decision-ready product outline before design and implementation. Make discovery collaborative and efficient: use short, relevant questions with clear options when the user may not know the terminology, and let their answers steer the next question.

## Working style

- Start by restating the idea in plain language and identifying what is already known.
- Ask only questions whose answers would materially change the product, security, workflow, or scope.
- Offer 2–5 distinct options for decisions that benefit from a menu, plus “a mix” or “something else” when sensible. Explain tradeoffs briefly.
- Ask in small batches, usually 2–4 related questions. Avoid dumping a long questionnaire on the user.
- Use the user's language, not product-management jargon. Define unfamiliar choices with a short example.
- Accept an answer like “not sure” and recommend a reasonable starting point with its assumption stated.
- Reuse prior answers. Do not ask the user to repeat a decision already made.
- Keep a compact decision record as discovery progresses: decision, chosen option, reason/assumption, and open question.
- Stop discovery when enough is known to produce the requested artifact. Do not force every topic to be decided.

## Guided question pattern

For an important decision, present:

1. A plain-language question.
2. A short list of realistic choices, each with a brief consequence.
3. A recommendation only when context supports one.
4. A clear way to choose a combination or state another option.

Example for sign-in:

> How should staff sign in?
>
> - Email and password: familiar and straightforward, with password recovery to plan for.
> - Phone number and one-time code: avoids passwords but depends on reliable SMS delivery.
> - PIN: fast on a managed/shared device; needs a safe reset and device/session policy.
> - Google or Apple sign-in: convenient when your users already use those accounts.
> - A combination: for example, email for setup and a PIN for daily access.
>
> Which fits your users and devices best? “Not sure” is fine.

Do not present an option as secure merely because it sounds convenient. For authentication, discuss account recovery, role/access needs, shared devices, and multi-factor protection when those affect the product.

## Discovery areas

Explore only what is relevant, in roughly this order:

- **Outcome:** What problem should the app solve, for whom, and what does success look like?
- **Users and roles:** Who uses it, what are their responsibilities, and which actions or information differ by role?
- **Core workflow:** What is the main task from start to finish? What happens before, during, and after it?
- **First release:** Which few capabilities are essential to validate the product? What can wait?
- **Access and identity:** Sign-in methods, account recovery, invitations, staff turnover, shared devices, and permissions where applicable.
- **Data and privacy:** What information is collected, who can see it, retention needs, and any sensitive data or regulatory context.
- **Platforms and conditions:** Mobile, web, offline/poor connectivity, location, camera, notifications, and existing systems.
- **Operations:** Who configures the product, handles errors, supports users, and reviews activity?
- **Constraints:** Timeline, budget, integrations, technical environment, and deployment requirements if known.

## Outputs

Produce only what the user needs. Useful artifacts include:

- A concise product brief with problem, target users, outcome, and scope.
- A role and permission outline.
- A primary user journey and key alternate/error paths.
- A prioritized first-release feature list with explicit exclusions or later ideas.
- A list of decisions and assumptions, marking unresolved items without blocking progress.
- Acceptance criteria for the next design or implementation step.

Use concrete language and avoid inventing business rules. Separate confirmed choices from proposed defaults. If a major uncertainty remains, show how it changes the design or implementation and ask the smallest useful question.

## Ready-to-build check

Before handing work to design or implementation, confirm that the brief makes clear:

- Who the primary users are and what they need to accomplish.
- The most important workflow and expected outcome.
- The first-release scope and the priority order.
- Any role, sign-in, sensitive-data, or integration requirements that affect architecture.
- Which assumptions are safe to proceed with and which decisions still need the user's input.
