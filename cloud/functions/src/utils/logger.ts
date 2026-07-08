export const logInfo = (msg: string, meta?: any) => console.log(JSON.stringify({ severity: 'INFO', message: msg, ...meta }));
export const logError = (msg: string, meta?: any) => console.error(JSON.stringify({ severity: 'ERROR', message: msg, ...meta }));
