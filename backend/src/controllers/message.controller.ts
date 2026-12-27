import { NextFunction, Request, Response } from 'express';
import { MessageService } from '../services/message.service';

// Get messages for a project (admins, or the project's owner and members)
export const getProjectMessages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const messages = await MessageService.getProjectMessages(req.params.projectId, req.user!.id, req.user!.role);

    res.status(200).json({ success: true, data: messages });
  } catch (error) {
    next(error);
  }
};
