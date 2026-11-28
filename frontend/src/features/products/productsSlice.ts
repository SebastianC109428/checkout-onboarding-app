import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { backendApi } from '../../api/backend';
import type { Fees, Product } from '../../types';

type LoadStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface ProductsState {
  items: Product[];
  status: LoadStatus;
  error: string | null;
  fees: Fees | null;
  feesStatus: LoadStatus;
}

export const initialProductsState: ProductsState = {
  items: [],
  status: 'idle',
  error: null,
  fees: null,
  feesStatus: 'idle',
};

export const fetchProducts = createAsyncThunk('products/fetch', () => backendApi.getProducts());

export const fetchFees = createAsyncThunk('products/fetchFees', () => backendApi.getFees());

const productsSlice = createSlice({
  name: 'products',
  initialState: initialProductsState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message || 'No pudimos cargar los productos';
      })
      .addCase(fetchFees.pending, (state) => {
        state.feesStatus = 'loading';
      })
      .addCase(fetchFees.fulfilled, (state, action) => {
        state.feesStatus = 'succeeded';
        state.fees = action.payload;
      })
      .addCase(fetchFees.rejected, (state) => {
        state.feesStatus = 'failed';
      });
  },
});

export default productsSlice.reducer;
