import * as cdk from 'aws-cdk-lib';
import { CheckoutStack } from '../lib/checkout-stack';

const app = new cdk.App();

new CheckoutStack(app, 'CheckoutStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? 'us-east-1',
  },
  description: 'Checkout app: CloudFront + S3 (SPA) + Lambda (API NestJS) + RDS PostgreSQL',
});
