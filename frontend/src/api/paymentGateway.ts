import { config } from '../appConfig';
import { request } from './http';

export interface Acceptance {
  acceptanceToken: string;
  policyUrl: string;
  personalAuthToken: string;
  personalDataUrl: string;
}

export interface CardData {
  number: string;
  cvc: string;
  expMonth: string;
  expYear: string;
  holder: string;
}

interface MerchantResponse {
  data: {
    presigned_acceptance: { acceptance_token: string; permalink: string };
    presigned_personal_data_auth: { acceptance_token: string; permalink: string };
  };
}

interface TokenResponse {
  data: { id: string };
}

/**
 * Llamadas directas del navegador a la pasarela, solo con la llave PÚBLICA.
 * Los datos de la tarjeta viajan del navegador a la pasarela y nunca pasan por
 * nuestro backend; el backend solo recibe el token.
 */
export const paymentGatewayApi = {
  async getAcceptance(): Promise<Acceptance> {
    const { data } = await request<MerchantResponse>(
      `${config.paymentApiUrl}/merchants/${config.paymentPublicKey}`,
    );
    return {
      acceptanceToken: data.presigned_acceptance.acceptance_token,
      policyUrl: data.presigned_acceptance.permalink,
      personalAuthToken: data.presigned_personal_data_auth.acceptance_token,
      personalDataUrl: data.presigned_personal_data_auth.permalink,
    };
  },

  async tokenizeCard(card: CardData): Promise<string> {
    const { data } = await request<TokenResponse>(`${config.paymentApiUrl}/tokens/cards`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.paymentPublicKey}` },
      body: JSON.stringify({
        number: card.number,
        cvc: card.cvc,
        exp_month: card.expMonth,
        exp_year: card.expYear,
        card_holder: card.holder,
      }),
    });
    return data.id;
  },
};
