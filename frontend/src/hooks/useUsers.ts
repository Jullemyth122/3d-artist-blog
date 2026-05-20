import { useState } from "react";
import { userService, type CreateUserPayload } from "../services/useService";
import type { UserData } from "../constant/types";

interface UseUsersReturn {
  user: UserData | null;
  users: UserData[] | null;
  isLoading: boolean;
  error: string | null;
  createUser: (payload: CreateUserPayload) => Promise<void>;
  getAllUsers: () => Promise<void>;
  reset: () => void;
}

export const useUsers = (): UseUsersReturn => {
  const [user, setUser] = useState<UserData | null>(null);
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createUser = async (payload: CreateUserPayload) => {
    setIsLoading(true);
    setError(null);
    try {
      const created = await userService.createUser(payload);
      setUser(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  };

  const getAllUsers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const fetchedUsers = await userService.getAllUsers();
      setUsers(fetchedUsers);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    setUser(null);
    setError(null);
  };

  return { user, users, isLoading, error, createUser, getAllUsers, reset };
};
