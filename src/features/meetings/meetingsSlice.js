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

const initialInquiries = loadVersionedStorage(
  STORAGE_KEYS.INQUIRIES,
  'sunriseInquiriesVersion',
  '1',
  []
);

const meetingsSlice = createSlice({
  name: 'meetings',
  initialState: {
    items: Array.isArray(initialMeetings) ? initialMeetings : [],
    inquiries: Array.isArray(initialInquiries) ? initialInquiries : [],
  },
  reducers: {
    hydrateMeetings(state, action) {
      if (Array.isArray(action.payload)) {
        state.items = action.payload;
        saveToStorage(STORAGE_KEYS.MEETINGS, state.items);
      }
    },
    addMeeting(state, action) {
      const meeting = {
        id: action.payload.id || `mtg-${Date.now().toString(36)}`,
        status: action.payload.status || 'Pending',
        createdAt: action.payload.createdAt || new Date().toISOString(),
        ...action.payload,
      };
      state.items = [meeting, ...state.items];
      saveToStorage(STORAGE_KEYS.MEETINGS, state.items);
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
    addInquiry(state, action) {
      const inquiry = {
        id: action.payload.id || `inq-${Date.now().toString(36)}`,
        createdAt: action.payload.createdAt || new Date().toISOString(),
        ...action.payload,
      };
      state.inquiries = [inquiry, ...state.inquiries];
      saveToStorage(STORAGE_KEYS.INQUIRIES, state.inquiries);
    },
    deleteInquiry(state, action) {
      state.inquiries = state.inquiries.filter((inq) => inq.id !== action.payload);
      saveToStorage(STORAGE_KEYS.INQUIRIES, state.inquiries);
    },
  },
});

export const {
  hydrateMeetings,
  addMeeting,
  updateMeetingStatus,
  deleteMeeting,
  addInquiry,
  deleteInquiry,
} = meetingsSlice.actions;
export default meetingsSlice.reducer;
