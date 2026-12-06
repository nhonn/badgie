package xyz.otterspark.badgie

import android.content.Intent
import android.os.Bundle
import com.margelo.nitro.app.device.IncomingLinks
import com.margelo.nitroui.runtime.NitroActivity

class MainActivity : NitroActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // Before JavaScript starts, which reads the launch link once.
    if (savedInstanceState == null) IncomingLinks.receive(intent?.data)
    super.onCreate(savedInstanceState)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    IncomingLinks.receive(intent.data)
  }
}
