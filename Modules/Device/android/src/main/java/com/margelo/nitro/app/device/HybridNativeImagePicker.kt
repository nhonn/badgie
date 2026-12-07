package com.margelo.nitro.app.device

import android.net.Uri
import androidx.activity.result.ActivityResultCallback
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts
import androidx.fragment.app.FragmentActivity
import com.canhub.cropper.CropImageContract
import com.canhub.cropper.CropImageContractOptions
import com.canhub.cropper.CropImageOptions
import com.canhub.cropper.CropImageView
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost
import android.graphics.Bitmap
import java.util.UUID

/** Photo picker, then a fixed-aspect crop (like expo-image-picker's `allowsEditing` + `aspect`). */
class HybridNativeImagePicker : HybridNativeImagePickerSpec() {
  companion object : HybridNativeImagePickerSpec.Companion {
    override fun pick(options: PickOptions): Promise<PickResult> {
      val promise = Promise<PickResult>()
      val activity = AndroidHost.activity
      onMain {
        PickFlow(activity, options) { result -> promise.resolve(result) }.pickFromLibrary()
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
