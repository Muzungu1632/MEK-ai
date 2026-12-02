package com.mek.theaetetus.ui.components

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MicNone
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.ContextCompat
import java.util.Locale

interface Speaker {
    fun speak(text: String)
    fun stop()
}

@Composable
fun rememberSpeaker(): Speaker {
    val context = LocalContext.current
    var tts by remember { mutableStateOf<TextToSpeech?>(null) }

    DisposableEffect(Unit) {
        val engine = TextToSpeech(context) { status ->
            if (status == TextToSpeech.SUCCESS) {
                tts?.let(::configureVoice)
            }
        }
        tts = engine
        onDispose {
            runCatching { engine.stop() }
            runCatching { engine.shutdown() }
        }
    }

    return remember(tts) {
        object : Speaker {
            override fun speak(text: String) {
                val engine = tts ?: return
                if (text.isBlank()) return
                runCatching { engine.stop() }
                engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "theaetetus_utterance")
            }

            override fun stop() {
                runCatching { tts?.stop() }
            }
        }
    }
}

private fun configureVoice(tts: TextToSpeech) {
    val voices = tts.voices ?: return
    val dutch = voices.filter { it.locale.language == "nl" }
    val preferred = dutch.firstOrNull { !it.isNetworkConnectionRequired() }
        ?: dutch.firstOrNull()
        ?: voices.firstOrNull { !it.isNetworkConnectionRequired() }
        ?: tts.defaultVoice
    preferred?.let { tts.voice = it }
    runCatching { tts.setLanguage(Locale("nl", "NL")) }
    tts.setSpeechRate(0.95f)
    tts.setPitch(1.0f)
}

@Composable
fun SpeakButton(
    text: String,
    speaker: Speaker,
    modifier: Modifier = Modifier
) {
    IconButton(onClick = { speaker.speak(text) }, modifier = modifier) {
        Icon(Icons.Filled.VolumeUp, contentDescription = "Lees voor")
    }
}

@Composable
fun VoiceInputButton(
    modifier: Modifier = Modifier,
    onResult: (String) -> Unit
) {
    val context = LocalContext.current
    var listening by remember { mutableStateOf(false) }

    val recognizer = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            SpeechRecognizer.isOnDeviceRecognitionAvailable(context)
        ) {
            runCatching { SpeechRecognizer.createOnDeviceSpeechRecognizer(context) }.getOrNull()
        } else {
            null
        }
    }

    DisposableEffect(recognizer) {
        val listener = object : RecognitionListener {
            override fun onResults(results: Bundle) {
                val text = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    ?.firstOrNull().orEmpty()
                if (text.isNotBlank()) onResult(text)
                listening = false
            }

            override fun onError(error: Int) {
                listening = false
            }

            override fun onReadyForSpeech(params: Bundle) {}
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(rmsdB: Float) {}
            override fun onBufferReceived(buffer: ByteArray) {}
            override fun onEndOfSpeech() { listening = false }
            override fun onPartialResults(partialResults: Bundle) {}
            override fun onEvent(eventType: Int, params: Bundle) {}
        }
        recognizer?.setRecognitionListener(listener)
        onDispose {
            runCatching { recognizer?.destroy() }
        }
    }

    fun launchRecognizer() {
        val rec = recognizer
        if (rec == null) {
            Toast.makeText(
                context,
                "On-device spraakherkenning is niet beschikbaar op dit toestel",
                Toast.LENGTH_LONG
            ).show()
            return
        }
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "nl-NL")
            putExtra(RecognizerIntent.EXTRA_PROMPT, "Spreek in")
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false)
        }
        listening = true
        val started = runCatching { rec.startListening(intent); true }.getOrDefault(false)
        if (!started) {
            listening = false
            Toast.makeText(context, "Spraakherkenning kon niet starten", Toast.LENGTH_SHORT).show()
        }
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) launchRecognizer()
    }

    IconButton(
        onClick = {
            when (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO)) {
                PackageManager.PERMISSION_GRANTED -> launchRecognizer()
                else -> permissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
            }
        },
        modifier = modifier
    ) {
        Icon(
            imageVector = if (listening) Icons.Filled.Mic else Icons.Filled.MicNone,
            contentDescription = "Inspreken"
        )
    }
}

@Composable
fun VoiceTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    minLines: Int = 1
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label) },
        modifier = modifier.fillMaxWidth(),
        minLines = minLines,
        trailingIcon = {
            VoiceInputButton { recognized ->
                onValueChange(if (value.isBlank()) recognized else "$value $recognized")
            }
        }
    )
}
