package com.margelo.nitro.app.device

import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost
import java.io.File

class HybridNativeFiles : HybridNativeFilesSpec() {
  companion object : HybridNativeFilesSpec.Companion {
    override val documentsDirectory: String
      get() = AndroidHost.context.applicationContext.filesDir.absolutePath

    override fun exists(path: String): Boolean = File(path).exists()

    override fun makeDirectory(path: String) {
      val directory = File(path)
      check(directory.isDirectory || directory.mkdirs()) { "Could not create $path." }
    }

    override fun copy(from: String, to: String): Promise<Unit> =
      Promise.async {
        File(from).copyTo(File(to), overwrite = true)
        Unit
      }

    override fun remove(path: String) {
      File(path).deleteRecursively()
    }

    override fun list(directory: String): Array<String> = File(directory).list() ?: emptyArray()

    override fun size(path: String): Double =
      File(path).walkTopDown().filter { it.isFile }.sumOf { it.length() }.toDouble()
  }
}
