import { createSlice } from '@reduxjs/toolkit';
import { DEFAULT_MEETINGS } from '../../data/seedData';
import {
  loadVersionedStorage,
  saveToStorage,
  STORAGE_KEYS,
} from '../../utils/localStorage';

const initialMeetings = loadVersionedStorage(
  STORAGE_KEYS.MEETINGS,
  'sunriseMeetingsVersion',
  '4',
  DEFAULT_MEETINGS
);

const meetingsSlice = createSlice({
  name: 'meetings',
  initialState: {
    items: Array.isArray(initialMeetings) ? initialMeetings : [],
  },
  reducers: {
    hydrateMeetings(state, action) {
      if (Array.isArray(action.payload)) {
        state.items = action.payload;
        saveToStorage(STORAGE_KEYS.MEETINGS, state.items);
      }
    },
    addMeeting(state, action) {
      const incomingId =
        action.payload.id ||
        action.payload.trackingId ||
        `MTG-${Date.now().toString(36).toUpperCase()}`;
      const meeting = {
        id: incomingId,
        trackingId: action.payload.trackingId || incomingId,
        status: action.payload.status || 'Pending',
        createdAt: action.payload.createdAt || new Date().toISOString(),
        ...action.payload,
      };
      if (!state.items.some((m) => m.id === meeting.id)) {
        state.items = [meeting, ...state.items];
        saveToStorage(STORAGE_KEYS.MEETINGS, state.items);
      }
    },
    updateMeetingStatus(state, action) {
      const target = state.items.find((m) => m.id === action.payload.id);
      if (target) {
        target.status = action.payload.status;
        saveToStorage(STORAGE_KEYS.MEETINGS, state.items);
      }
    },
    deleteMeeting(state, action) {
      state.items = state.items.filter((m) => m.id !== action.payload);
      saveToStorage(STORAGE_KEYS.MEETINGS, state.items);
    },
  },
});

export const {
  hydrateMeetings,
  addMeeting,
  updateMeetingStatus,
  deleteMeeting,
} = meetingsSlice.actions;
export default meetingsSlice.reducer;
