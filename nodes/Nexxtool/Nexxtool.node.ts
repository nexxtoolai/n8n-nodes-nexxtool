import type { IDataObject, IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription } from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';

function record(value: unknown): Record<string, unknown> | undefined {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
		? value as Record<string, unknown>
		: undefined;
}

export function checkReceipt(response: unknown, reply: string): IDataObject {
	const res = record(response);
	const body = record(res?.body);
	const valid = res?.statusCode === 200 && body !== undefined &&
		typeof body.validation_id === 'string' && body.validation_id.length > 0 &&
		Array.isArray(body.issues) && typeof body.pass === 'boolean';
	const factsChecked = valid && record(body?.knowledge)?.checked === true;
	const approved = Boolean(valid && factsChecked && body?.pass === true && 
		Array.isArray(body.issues) && body.issues.length === 0);
	return {
		approved,
		decision: !valid ? 'validation_unavailable_or_invalid' : !factsChecked ? 'facts_not_checked' : !approved ? 'reply_blocked' : 'checks_passed',
		customerReply: approved ? reply : null,
		validationId: valid ? body?.validation_id as string : null,
		requiresHumanReview: !approved,
	};
}

export class Nexxtool implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Nexxtool AI',
		name: 'nexxtool',
		icon: { light: 'file:nexxtool.svg', dark: 'file:nexxtool.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: 'Verify a customer reply',
		description: 'Check a customer reply against configured business facts and privacy rules',
		defaults: { name: 'Nexxtool AI' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [{ name: 'nexxtoolApi', required: true }],
		properties: [
			{
				displayName: 'Operation', name: 'operation', type: 'options', noDataExpression: true,
				options: [{ name: 'Verify Reply', value: 'verifyReply', action: 'Verify a customer reply' }], default: 'verifyReply',
			},
			{
				displayName: 'Reply',
				name: 'reply',
				type: 'string',
				typeOptions: { rows: 4 },
				default: '={{ $json.reply }}',
				required: true,
				description: 'Draft customer reply to check before sending',
			},
			{
				displayName: 'Only connect an approved result to your send step. A blocked or unverified reply requires human review.',
				name: 'notice',
				type: 'notice',
				default: '',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const input = this.getInputData();
		const output: INodeExecutionData[] = [];
		for (let itemIndex = 0; itemIndex < input.length; itemIndex++) {
			const raw = this.getNodeParameter('reply', itemIndex);
			const reply = typeof raw === 'string' ? raw.trim() : '';
			let result: IDataObject = {
				approved: false, decision: 'invalid_reply', customerReply: null,
				validationId: null, requiresHumanReview: true,
			};
			if (reply && typeof raw === 'string' && raw.length <= 20000) {
				try {
					const response = await this.helpers.httpRequestWithAuthentication.call(this, 'nexxtoolApi', {
						method: 'POST',
						url: 'https://nexxtool.ai/v1/validate',
						body: {
							output: reply,
							contract: { type: 'text', min_length: 5, block_private_data: true },
							check_facts: true,
							metadata: { feature: 'n8n-nexxtool-node' },
						},
						json: true,
						timeout: 30000,
						disableFollowRedirect: true,
						returnFullResponse: true,
						ignoreHttpStatusErrors: true,
					});
					result = checkReceipt(response, reply);
				} catch {
					result.decision = 'validation_unavailable_or_invalid';
				}
			}
			output.push({ json: result, pairedItem: { item: itemIndex } });
		}
		return [output];
	}
}
