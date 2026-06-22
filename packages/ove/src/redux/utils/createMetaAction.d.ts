declare function createMetaAction<TPayload = unknown>(
  description: string,
  payloadReducer?: (...args: any[]) => TPayload
): any;

export default createMetaAction;
