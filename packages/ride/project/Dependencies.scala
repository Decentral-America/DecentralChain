import org.portablescala.sbtplatformdeps.PlatformDepsPlugin.autoImport.*
import sbt.Keys.scalaVersion
import sbt.{Def, *}
import scalapb.compiler.Version.scalapbVersion

// Trimmed Dependencies for the standalone packages/ride build.
// Only includes dependencies needed by lang/ and repl/ subprojects.
object Dependencies {

  val gProtoVersion = "4.37.1"
  val gProto        = "com.google.protobuf" % "protobuf-java" % gProtoVersion

  val overrides = Def.setting(
    Seq(
      "org.scala-lang" %% "scala3-library" % scalaVersion.value,
      gProto
    )
  )

  lazy val protoSchemasLib =
    ("io.decentralchain" % "protobuf-schemas" % "1.6.6").classifier("protobuf-src").intransitive()

  private def web3jModule(module: String) = "org.web3j" % module % "6.2.0"

  def monixModule(module: String): Def.Initialize[ModuleID] =
    Def.setting("io.monix" %%% s"monix-$module" % "3.5.2")

  val googleGuava = "com.google.guava"  % "guava"           % "33.8.0-jre"
  val logback     = "ch.qos.logback"    % "logback-classic" % "1.6.10"
  val curve25519  = "io.decentralchain" % "curve25519"      % "1.0.1"

  val scalaLogging: ModuleID = "com.typesafe.scala-logging" %% "scala-logging" % "4.0.0"

  val scalaTest   = "org.scalatest" %% "scalatest" % "3.2.20" % Test
  val scalaJsTest = Def.setting("com.lihaoyi" %%% "utest" % "0.9.5" % Test)

  private def sttp3Module(module: String) = "com.softwaremill.sttp.client3" %% module % "3.11.1"
  val sttp3                               = sttp3Module("core")

  lazy val circe: Def.Initialize[Seq[ModuleID]] = Def.setting {
    val circeVersion = "0.14.17"
    Seq(
      "io.circe" %%% "circe-core",
      "io.circe" %%% "circe-parser"
    ).map(_ % circeVersion)
  }

  def amazonCorretto(c: String): ModuleID =
    ("software.amazon.cryptools" % "AmazonCorrettoCryptoProvider" % "2.6.0").classifier(c)

  val cryptoProviders = Seq(
    "org.conscrypt" % "conscrypt-openjdk-uber" % "2.10.0",
    amazonCorretto("osx-aarch_64"),
    "org.bouncycastle" % "bcprov-jdk18on" % "1.87"
  )

  val lang = Def.setting(
    Seq(
      monixModule("eval").value,
      "org.typelevel" %%% "cats-core" % "2.13.0",
      "com.lihaoyi"   %%% "fastparse" % "3.1.1",
      "org.typelevel" %%% "cats-mtl"  % "1.7.0",
      "ch.obermuhlner"  % "big-math"  % "2.3.2",
      googleGuava,
      curve25519,
      "io.decentralchain" % "groth16" % "0.2.1.2",
      web3jModule("crypto").excludeAll(ExclusionRule("org.bouncycastle", "bcprov-jdk15on")),
      protoSchemasLib % "protobuf"
    ) ++ cryptoProviders
  )

  lazy val scalapbRuntimeJS = Def.setting(
    Seq(
      "com.thesamet.scalapb" %%% "scalapb-runtime" % scalapbVersion,
      "com.thesamet.scalapb" %%% "scalapb-runtime" % scalapbVersion % "protobuf"
    )
  )

  lazy val test: Seq[ModuleID] = scalaTest +: Seq(
    logback,
    "org.scalatestplus" %% "scalacheck-1-20" % "3.2.20.0",
    "org.scalacheck"    %% "scalacheck"      % "1.20.0",
    "org.mockito"        % "mockito-core"    % "5.25.0",
    "org.scalamock"     %% "scalamock"       % "7.6.3"
  ).map(_ % Test)

  lazy val logDeps: Seq[ModuleID] = Seq(logback % Runtime)
}
