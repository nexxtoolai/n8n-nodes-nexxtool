import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, INodeProperties } from 'n8n-workflow';

export class NexxtoolApi implements ICredentialType {
	name = 'nexxtoolApi';
	displayName = 'Nexxtool API';
	icon = { light: 'file:../nodes/Nexxtool/nexxtool.svg', dark: 'file:../nodes/Nexxtool/nexxtool.dark.svg' } as const;
	documentationUrl = 'https://nexxtool.ai/docs/quickstart';
	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Create a validation API key in your Nexxtool dashboard. Testing the credential uses one normal check.',
		},
	];
	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://nexxtool.ai',
			url: '/v1/validate',
			method: 'POST',
			body: { output: 'Nexxtool credential verification.', contract: { type: 'text', min_length: 5, block_private_data: true } },
		},
	};
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: { Authorization: '=Bearer {{$credentials.apiKey}}' },
		},
	};
}
