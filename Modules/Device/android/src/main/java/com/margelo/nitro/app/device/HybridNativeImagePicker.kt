package com.margelo.nitro.app.device

import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import androidx.activity.result.ActivityResultCallback
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.fragment.app.FragmentActivity
import com.canhub.cropper.CropImageContract
import com.canhub.cropper.CropImageContractOptions
import com.canhub.cropper.CropImageOptions
import com.canhub.cropper.CropImageView
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost
import android.graphics.Bitmap
import java.io.File
import java.util.UUID

/** Photo picker or camera, then a fixed-aspect crop (like expo-image-picker's `allowsEditing` + `aspect`). */
class HybridNativeImagePicker : HybridNativeImagePickerSpec() {
  companion object : HybridNativeImagePickerSpec.Companion {
    override fun pick(options: PickOptions): Promise<PickResult> {
      val promise = Promise<PickResult>()
      val activity = AndroidHost.activity
      onMain {
        val flow = PickFlow(activity, options) { result -> promise.resolve(result) }
        when (options.source) {
          PickSource.LIBRARY -> flow.pickFromLibrary()
          PickSource.CAMERA -> flow.takePhoto()
        }
      }
      return promise
    }
  }
}

private class PickFlow(
  private val activity: FragmentActivity,
  private val options: PickOptions,
  private val finish: (PickResult) -> Unit,
) {
  private fun <I, O> launch(contract: ActivityResultContract<I, O>, input: I, callback: (O) -> Unit) {
    var launcher: ActivityResultLauncher<I>? = null
    launcher =
      activity.activityResultRegistry.register(
        "app-device-picker-${UUID.randomUUID()}",
        contract,
        ActivityResultCallback { output ->
          launcher?.unregister()
          callback(output)
        },
      )
    launcher.launch(input)
  }

  private fun cancelled() = finish(PickResult(PickStatus.CANCELLED, null))

  fun pickFromLibrary() {
    launch(
      ActivityResultContracts.PickVisualMedia(),
      PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly),
    ) { uri ->
      if (uri == null) cancelled() else crop(uri)
    }
  }

  fun takePhoto() {
    val granted =
      ContextCompat.checkSelfPermission(activity, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
    if (granted) {
      capture()
      return
    }
    launch(ActivityResultContracts.RequestPermission(), Manifest.permission.CAMERA) { allowed ->
      if (allowed) capture() else finish(PickResult(PickStatus.DENIED, null))
    }
  }

  private fun capture() {
    val directory = File(activity.cacheDir, "camera").apply { mkdirs() }
    val file = File(directory, "${UUID.randomUUID()}.jpg")
    val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.device.fileprovider", file)
    launch(ActivityResultContracts.TakePicture(), uri) { saved ->
      if (saved) crop(uri) else cancelled()
    }
  }

  private fun crop(source: Uri) {
    val side = options.maxSide.toInt()
    val cropOptions =
      CropImageOptions(
        imageSourceIncludeGallery = false,
        imageSourceIncludeCamera = false,
        fixAspectRatio = true,
        aspectRatioX = options.aspectWidth.toInt(),
        aspectRatioY = options.aspectHeight.toInt(),
        outputCompressFormat = Bitmap.CompressFormat.JPEG,
        outputCompressQuality = (options.quality * 100).toInt(),
        outputRequestWidth = side,
        outputRequestHeight = side,
        outputRequestSizeOptions = CropImageView.RequestSizeOptions.RESIZE_INSIDE,
      )
    launch(CropImageContract(), CropImageContractOptions(source, cropOptions)) { result ->
      val path = if (result.isSuccessful) result.getUriFilePath(activity, uniqueName = true) else null
      if (path == null) cancelled() else finish(PickResult(PickStatus.PICKED, path))
    }
  }
}
