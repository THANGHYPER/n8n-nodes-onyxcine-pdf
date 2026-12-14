export type NodePropertyTypes = "string" | "number" | "boolean" | "options" | "json";

export interface INodePropertyOptions {
  name: string;
  value: string | number | boolean;
  description?: string;
  action?: string;
}

export interface IDisplayOptions {
  show?: Record<string, Array<string | number | boolean>>;
  hide?: Record<string, Array<string | number | boolean>>;
}

export interface INodeProperties {
  displayName: string;
  name: string;
  type: NodePropertyTypes;
  default: unknown;
  required?: boolean;
  description?: string;
  hint?: string;
  placeholder?: string;
  typeOptions?: Record<string, unknown>;
  options?: INodePropertyOptions[];
  displayOptions?: IDisplayOptions;
  noDataExpression?: boolean;
}

export interface ICredentialType {
  name: string;
  displayName: string;
  documentationUrl?: string;
  properties: INodeProperties[];
  authenticate?: {
    type: "generic";
    properties: {
      headers?: Record<string, string>;
    };
  };
  test?: {
    request: {
      baseURL?: string;
      url: string;
      method?: string;
    };
  };
}

export interface INodeTypeDescription {
  displayName: string;
  name: string;
  icon?: string;
  group: string[];
  version: number;
  subtitle?: string;
  description: string;
  defaults: { name: string };
  inputs: string[];
  outputs: string[];
  credentials?: Array<{ name: string; required?: boolean }>;
  properties: INodeProperties[];
}

export interface IBinaryData {
  data: string;
  mimeType: string;
  fileName?: string;
  fileExtension?: string;
}

export interface INodeExecutionData {
  json: Record<string, unknown>;
  binary?: Record<string, IBinaryData>;
  pairedItem?: { item: number };
}

export type BinaryDataInput = Uint8Array;

export interface IExecuteFunctions {
  getInputData(): INodeExecutionData[];
  getNodeParameter(parameterName: string, itemIndex: number, fallbackValue?: unknown): unknown;
  getCredentials(type: string): Promise<Record<string, unknown>>;
  continueOnFail(): boolean;
  getNode(): { name: string; type: string };
  helpers: {
    prepareBinaryData(binaryData: BinaryDataInput, fileName?: string, mimeType?: string): Promise<IBinaryData>;
  };
}

declare const Buffer: {
  from(data: ArrayBuffer | Uint8Array): Uint8Array;
};

export interface INodeType {
  description: INodeTypeDescription;
  execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]>;
}
