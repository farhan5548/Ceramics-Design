import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

const baseUrl = import.meta.env.VITE_API_URL || '/api';

export const sunriseApi = createApi({
  reducerPath: 'sunriseApi',
  baseQuery: fetchBaseQuery({
    baseUrl,
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth?.token;
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['Products', 'Meetings', 'Settings'],
  endpoints: (builder) => ({
    getHealth: builder.query({
      query: () => '/health',
    }),
    getProducts: builder.query({
      query: () => '/products',
      transformResponse: (res) => res?.data || [],
      providesTags: ['Products'],
    }),
    createProduct: builder.mutation({
      query: (body) => ({
        url: '/products',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Products'],
    }),
    updateProduct: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/products/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Products'],
    }),
    deleteProduct: builder.mutation({
      query: (id) => ({
        url: `/products/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Products'],
    }),
    replaceAllProducts: builder.mutation({
      query: (products) => ({
        url: '/products/bulk',
        method: 'PUT',
        body: { products },
      }),
      invalidatesTags: ['Products'],
    }),
    clearRemoteProducts: builder.mutation({
      query: () => ({
        url: '/products',
        method: 'DELETE',
      }),
      invalidatesTags: ['Products'],
    }),
    getMeetings: builder.query({
      query: () => '/meetings',
      transformResponse: (res) => res?.data || [],
      providesTags: ['Meetings'],
    }),
    submitMeeting: builder.mutation({
      query: (body) => ({
        url: '/meetings',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Meetings'],
    }),
    updateMeetingStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/meetings/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Meetings'],
    }),
    deleteRemoteMeeting: builder.mutation({
      query: (id) => ({
        url: `/meetings/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Meetings'],
    }),
    submitContact: builder.mutation({
      query: (body) => ({
        url: '/contact',
        method: 'POST',
        body,
      }),
    }),
    sendChatMessage: builder.mutation({
      query: (message) => ({
        url: '/chat',
        method: 'POST',
        body: { message },
      }),
    }),
    loginAdmin: builder.mutation({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
    }),
    updateRemoteSettings: builder.mutation({
      query: (body) => ({
        url: '/settings',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Settings'],
    }),
  }),
});

export const {
  useGetHealthQuery,
  useGetProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useReplaceAllProductsMutation,
  useClearRemoteProductsMutation,
  useGetMeetingsQuery,
  useSubmitMeetingMutation,
  useUpdateMeetingStatusMutation,
  useDeleteRemoteMeetingMutation,
  useSubmitContactMutation,
  useSendChatMessageMutation,
  useLoginAdminMutation,
  useUpdateRemoteSettingsMutation,
} = sunriseApi;
