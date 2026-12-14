"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OnyxcinePdfApi = void 0;
class OnyxcinePdfApi {
    name = "onyxcinePdfApi";
    displayName = "Onyxcine PDF API";
    documentationUrl = "https://onyxcine.com/pdf/docs";
    properties = [
        {
            displayName: "API Key",
            name: "apiKey",
            type: "string",
            typeOptions: { password: true },
            default: "",
            required: true,
            placeholder: "oxpdf_live_...",
            hint: "Get 50 free renders/month via 15s Email OTP (no card) at https://onyxcine.com/pdf#api-keys",
        },
        {
            displayName: "Base URL",
            name: "baseUrl",
            type: "string",
            default: "https://onyxcine.com",
            required: true,
            description: "Onyxcine PDF API origin. Must use https:// in production.",
        },
    ];
    authenticate = {
        type: "generic",
        properties: {
            headers: {
                Authorization: "=Bearer {{$credentials.apiKey}}",
            },
        },
    };
    test = {
        request: {
            baseURL: "={{$credentials.baseUrl}}",
            url: "/api/v1/pdf/templates",
            method: "GET",
        },
    };
}
exports.OnyxcinePdfApi = OnyxcinePdfApi;
