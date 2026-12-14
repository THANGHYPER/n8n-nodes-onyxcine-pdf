import type { IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription } from "../../types/n8n-minimal";
export declare class OnyxcinePdf implements INodeType {
    description: INodeTypeDescription;
    execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]>;
}
