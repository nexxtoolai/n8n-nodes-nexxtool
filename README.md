# Nexxtool AI for n8n

Verify AI-generated customer replies before an outbound send action. Nexxtool checks the draft against configured business facts and privacy rules. The node returns an explicit approval decision and never sends a message itself.

## Start free

Create your own free Nexxtool account at [nexxtool.ai](https://nexxtool.ai). The free plan includes regular checks and a separate allowance for knowledge checks using Nexxtool’s AI. The node requires knowledge checks to have run before it approves a reply. If you need a higher allowance later, you can choose a paid plan at [current pricing](https://nexxtool.ai/#pricing); no payment or subscription is initiated by the node.

## Setup

1. Create a Nexxtool account at https://nexxtool.ai and configure accurate business facts. Ensure knowledge checks are available.
2. Create a validation API key in your Nexxtool dashboard. Add the Nexxtool API credential in n8n. Keep your key in encrypted credentials, not the workflow. The credential connection test makes one normal validation check.
3. Add the Nexxtool AI node after the chatbot’s draft-generating step. Set Reply to your draft field (default: `{{ $json.reply }}`).
4. Add an If node after Nexxtool. Only when `approved` is strictly true should the downstream action send `customerReply`. Otherwise route the conversation to human review. Do not send the original draft from a different branch.

## Output

- `approved`: true only for a valid successful receipt, completed fact check and no issues.
- `decision`: checks_passed, reply_blocked, facts_not_checked, invalid_reply or validation_unavailable_or_invalid.
- `customerReply`: approved draft, or null.
- `validationId`: receipt identifier when available.
- `requiresHumanReview`: inverse of approved.

The API receives the draft text. Each call uses your Nexxtool account’s applicable check allowance. A passing result means the configured checks found no issue, not proof that every statement is true. Keep policies current. Verify order-specific information against trusted live records and send only data you are authorized to share.

## Test using synthetic data

Add the synthetic fact "Returns accepted within 30 days of delivery." Try the matching 30-day reply, then a 60-day reply. The latter should be held for review. Missing fact checks, invalid receipt structures and unavailable responses must not authorize sending. Use a test account or test key before deploying to live customers.

## Development

Run npm ci, npm run build, npm test, and npm run lint. Publish only after independently testing in an n8n instance and reviewing the release configuration.

## Documentation

- https://nexxtool.ai/docs/quickstart
- https://nexxtool.ai/docs/api-reference
- https://nexxtool.ai/docs/knowledge-checks

This project is a pre-release draft. It is not yet verified or distributed by n8n.
