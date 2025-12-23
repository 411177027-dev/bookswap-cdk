import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';

export class LambdaStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // 建立 DynamoDB 表格（範例）
    const booksTable = new dynamodb.Table(this, 'BooksTable', {
      tableName: 'Books',
      partitionKey: { 
        name: 'PK', 
        type: dynamodb.AttributeType.STRING 
      },
      sortKey: { 
        name: 'SK', 
        type: dynamodb.AttributeType.STRING 
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST, // 按需計費
      removalPolicy: cdk.RemovalPolicy.DESTROY, // 測試用，正式環境改為 RETAIN
    });

    // 建立 GSI（全域二級索引）
    booksTable.addGlobalSecondaryIndex({
      indexName: 'courseCode-createdAt-index',
      partitionKey: { 
        name: 'courseCode', 
        type: dynamodb.AttributeType.STRING 
      },
      sortKey: { 
        name: 'createdAt', 
        type: dynamodb.AttributeType.STRING 
      },
    });

    // 建立 S3 Bucket（儲存圖片）
    const imageBucket = new s3.Bucket(this, 'BookImagesBucket', {
      bucketName: `bookswap-images-${cdk.Aws.ACCOUNT_ID}`, // 自動加上帳號ID避免重複
      removalPolicy: cdk.RemovalPolicy.DESTROY, // 測試用
      autoDeleteObjects: true, // 刪除 Stack 時自動清空
    });

    // 建立 Lambda 函數（範例）
    const bookCreateFn = new lambda.Function(this, 'BookCreateFunction', {
      functionName: 'BookCreate',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        exports.handler = async (event) => {
          console.log('Event:', JSON.stringify(event, null, 2));
          return {
            statusCode: 200,
            body: JSON.stringify({ message: 'Book created successfully' })
          };
        };
      `), // 內嵌程式碼，測試用
      memorySize: 512,
      timeout: cdk.Duration.seconds(10),
      environment: {
        BOOKS_TABLE: booksTable.tableName,
        BUCKET_NAME: imageBucket.bucketName,
      },
    });

    // 授予 Lambda 權限
    booksTable.grantWriteData(bookCreateFn); // 可以寫入 DynamoDB
    imageBucket.grantPut(bookCreateFn);      // 可以上傳到 S3

    // 輸出資源資訊
    new cdk.CfnOutput(this, 'BooksTableName', {
      value: booksTable.tableName,
      description: 'Books DynamoDB Table Name',
    });

    new cdk.CfnOutput(this, 'ImageBucketName', {
      value: imageBucket.bucketName,
      description: 'Image S3 Bucket Name',
    });

    new cdk.CfnOutput(this, 'BookCreateFunctionArn', {
      value: bookCreateFn.functionArn,
      description: 'BookCreate Lambda Function ARN',
    });
  }
}
// Test CI/CD
