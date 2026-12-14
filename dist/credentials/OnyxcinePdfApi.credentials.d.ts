import type { ICredentialType, INodeProperties } from "../types/n8n-minimal";
export declare class OnyxcinePdfApi implements ICredentialType {
    name: string;
    displayName: string;
    documentationUrl: string;
    properties: INodeProperties[];
    authenticate: {
        type: "generic";
        properties: {
            headers: {
                Authorization: string;
            };
        };
    };
    test: {
        request: {
            baseURL: string;
            url: string;
            method: string;
        };
    };
}
