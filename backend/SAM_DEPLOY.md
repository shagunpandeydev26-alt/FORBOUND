# AWS SAM deployment (prepared, NOT deployed)

This repo includes a minimal SAM template (`template.yaml`) targeting **ap-south-1**.

## Prerequisites
- AWS CLI configured (`aws configure`) for an IAM principal allowed to deploy (see README / report).
- AWS SAM CLI installed.
- Node.js 20+.

## Build & deploy (exact commands)

```bash
# from repo root
sam validate --lint
sam build
sam deploy --guided --region ap-south-1
```

For non-guided deploy after first run:
```bash
sam build
sam deploy --region ap-south-1
```

`samconfig.toml` defaults: stack `fogbound-backend`, region `ap-south-1`, resolve_s3=true, CAPABILITY_IAM.

## Frontend CORS / config
- Template parameter `FrontendOrigin` defaults to `http://localhost:5173`. Set it to the deployed frontend origin when deploying.
- After deploy, set frontend `VITE_API_BASE_URL` to the stack output `ApiBaseUrl`.

## Notes
- No AWS resources were created by this preparation step.
- DynamoDB table uses PAY_PER_REQUEST and `Retain` deletion policy.
- Lambda uses least-privilege DynamoDB CRUD scoped to the single table.
