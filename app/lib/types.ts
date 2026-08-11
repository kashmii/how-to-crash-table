export type PlayerType = {
  id: number;
  name: string;
  description: string;
  exploitStrategy: string;
};

export type Place = {
  id: string;
  name: string;
};

export type Player = {
  id: string;
  nickname: string;
  playerTypeId: number;
  memo: string;
  exploitStrategy: string;
  createdAt: string;
  updatedAt: string;
  playerType: PlayerType;
  places: Place[];
};
