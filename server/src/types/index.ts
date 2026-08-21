import { Request } from 'express';
import { TokenPayload } from '../utils/jwt';

export interface AuthedRequest extends Request {
  user?: TokenPayload;
}
