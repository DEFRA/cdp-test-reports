import { ListObjectsV2Command } from '@aws-sdk/client-s3'

export async function listReportFolder(request, bucket, folder) {
  try {
    const response = await request.s3Client.send(
      new ListObjectsV2Command({ Bucket: bucket, Prefix: folder })
    )

    return (response.Contents ?? []).map(({ Key, Size }) => ({
      name: Key.replace(folder, ''),
      size: Size
    }))
  } catch (error) {
    request.logger.info(error, `Unable to list content of ${bucket}/${folder}`)
    return []
  }
}
